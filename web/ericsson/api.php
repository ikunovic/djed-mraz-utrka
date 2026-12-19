<?php
// 🎅 Ericsson "Utrka s Djedom Mrazom" (19.12.2026.) - javna ljestvica + upravljanje s weba (v3).
// GET  -> {ok, board:[{name,distance_m,time_s,failed,beat_santa,at}], finish_m, santa_m, updated, live, lives}
// Pravila: cilj finish_m (1500 m), tko prvi; time_s = vrijeme do cilja na stotinke; tko ne stigne u 90 s nema vremena (failed='vrijeme').
// GET ?ping -> {ok, api, version} bez baze (provjera da je stranica gore).
//
// STANICA (laptop s LFS-om, server.mjs), svaki POST nosi "key":
//   {key, station?, board, finish_m, santa_m}  -> ljestvica te stanice (stanice 1 i 2 se spajaju u GET-u)
//   {key, station?, live:{...}|null}           -> stanje runde uživo (svake 2 s)
//   {key, station, poll:{ack, state}}           -> javi stanje laptopa, dobij naredbe operatera s weba novije od "ack"
// OPERATER (operator.html na webu, bilo koji uređaj), POST nosi "op" (lozinka operatera; ako nije posebno postavljena, isti ključ kao stanica):
//   {op, stations:1}                             -> stanje obje stanice (je li laptop online, LFS, runda, nadimak, metri)
//   {op, cmd:{station, action, name?, level?}}  -> naredba za laptop: name | start | stop | new | prepare | level
//   {op, queue:{station, action, name?, idx?}}  -> red čekanja: add (može više imena odvojenih zarezom) | remove | up | clear | take
//   {op, pair:1}                                 -> kod od 6 brojeva (10 min, jednom, max 5 pokušaja) za uparivanje laptopa
// UPARIVANJE: laptop {pair:"123456"} (bez key) -> {ok, key}; tools/upari.mjs zapiše lokalno-web-kljuc.txt
// Ključ je samo na računalu stanice (lokalno-web-kljuc.txt) i u password manageru; ovdje je samo njegov sha256.
// Spremamo samo nadimak djeteta, metre i je li prestiglo Djeda - ništa drugo.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

const KEY_SHA256 = 'ZAMIJENI_SHA256_KLJUCA';
const OP_SHA256 = '';            // prazno = operater se prijavljuje ključem stanice; inače sha256 posebne lozinke operatera
const MAX_ROWS = 60;
const STATIONS = [1, 2];

function out(array $x, int $code = 200): void { http_response_code($code); echo json_encode($x, JSON_UNESCAPED_UNICODE); exit; }
function clean_name($s): string { return mb_substr(trim(preg_replace('/[^\p{L}\p{N} ._\-!]/u', '', (string) $s)), 0, 16); }
function ok_secret(string $hash, $given): bool { return $hash !== '' && strlen($hash) === 64 && hash_equals($hash, hash('sha256', (string) $given)); }

const API_VERSION = 3;
if (isset($_GET['ping'])) out(['ok' => true, 'api' => 'ericsson', 'version' => API_VERSION, 'time' => gmdate('c')]);

$ROOT = dirname(__DIR__, 2);
$cfgFile = getenv('ERICSSON_DB_CONFIG') ?: $ROOT . '/db-config.php';     // test: druga datoteka (SQLite)
if (!is_file($cfgFile)) out(['ok' => false, 'error' => 'Server nije podešen.'], 500);
require $cfgFile;
try {
    $pdo = isset($DB_DSN) ? new PDO($DB_DSN) : new PDO("mysql:host={$DB_HOST};dbname={$DB_NAME};charset=utf8mb4", $DB_USER, $DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (Throwable $e) { out(['ok' => false, 'error' => 'Baza trenutno nije dostupna.'], 503); }
$pdo->exec($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
    ? "CREATE TABLE IF NOT EXISTS ericsson_board (id TINYINT PRIMARY KEY, data MEDIUMTEXT NOT NULL, updated_at DATETIME NOT NULL) DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci"
    : "CREATE TABLE IF NOT EXISTS ericsson_board (id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)");
date_default_timezone_set('Europe/Zagreb');

// Retci tablice: 1 ljestvica (stara, bez stanice), 2 uživo (staro); 10+N ljestvica stanice N, 20+N uživo, 30+N naredbe, 40+N stanje laptopa, 50 kod za uparivanje, 60+N red čekanja stanice N (briše se nakon upotrebe).
function row_get(PDO $pdo, int $id): ?array {
    $st = $pdo->prepare("SELECT data, updated_at FROM ericsson_board WHERE id = ?"); $st->execute([$id]);
    $r = $st->fetch(); return $r ?: null;
}
function row_put(PDO $pdo, int $id, $data): void {
    $st = $pdo->prepare("REPLACE INTO ericsson_board (id, data, updated_at) VALUES (?, ?, ?)");
    $st->execute([$id, json_encode($data, JSON_UNESCAPED_UNICODE), date('Y-m-d H:i:s')]);
}
function fresh(?array $r, int $s): bool { return $r !== null && strtotime($r['updated_at']) >= time() - $s; }
function station_of($v): int { $n = (int) $v; return in_array($n, STATIONS, true) ? $n : 0; }

function clean_live($L): ?array {
    if (!is_array($L)) return null;
    $kids = [];
    foreach (array_slice((array) ($L['kids'] ?? []), 0, 4) as $k) {
        if (!is_array($k)) continue;
        $n = clean_name($k['name'] ?? ''); if ($n === '') continue;
        $t = isset($k['time_s']) && is_numeric($k['time_s']) ? round((float) $k['time_s'], 2) : null;
        $kids[] = ['name' => $n, 'distance_m' => max(0, min(20000, (int) ($k['distance_m'] ?? 0))), 'finished' => !empty($k['finished']),
                   'failed' => in_array($k['failed'] ?? null, ['udarac', 'vrijeme'], true) ? $k['failed'] : null, 'time_s' => $t];
    }
    return ['phase' => in_array($L['phase'] ?? '', ['countdown', 'running'], true) ? $L['phase'] : 'running',
            'time_left_s' => max(0, min(600, (int) ($L['time_left_s'] ?? 0))), 'finish_m' => (int) ($L['finish_m'] ?? 0),
            'kids' => $kids, 'santa_m' => max(0, min(20000, (int) ($L['santa_m'] ?? 0))),
            'santa_wait_s' => isset($L['santa_wait_s']) && is_numeric($L['santa_wait_s']) ? (int) $L['santa_wait_s'] : null];
}
function clean_board($board): array {
    $rows = [];
    foreach (array_slice((array) $board, 0, 500) as $r) {
        if (!is_array($r)) continue;
        $name = clean_name($r['name'] ?? ''); $d = (int) ($r['distance_m'] ?? 0);
        if ($name === '' || $d < 0 || $d > 20000) continue;
        $t = isset($r['time_s']) && is_numeric($r['time_s']) ? round((float) $r['time_s'], 2) : null;
        if ($t !== null && ($t <= 0 || $t > 600)) $t = null;
        $rows[] = ['name' => $name, 'distance_m' => $d, 'time_s' => $t,
                   'failed' => in_array($r['failed'] ?? null, ['udarac', 'vrijeme'], true) ? $r['failed'] : null,
                   'beat_santa' => !empty($r['beat_santa']), 'at' => substr((string) ($r['at'] ?? ''), 0, 25)];
    }
    return $rows;
}
function rank_sort(array $rows): array {
    usort($rows, fn($a, $b) => [($a['time_s'] ?? INF), -$a['distance_m']] <=> [($b['time_s'] ?? INF), -$b['distance_m']]);
    return $rows;
}
// stanje laptopa koje operater vidi (samo ono što treba za upravljanje)
function clean_state($S): array {
    $S = is_array($S) ? $S : [];
    $lane = is_array($S['lane'] ?? null) ? $S['lane'] : [];
    $levels = [];
    foreach (array_slice((array) ($S['levels'] ?? []), 0, 6, true) as $k => $v) $levels[(string) $k] = mb_substr((string) $v, 0, 40);
    return [
        'phase' => in_array($S['phase'] ?? '', ['idle', 'countdown', 'running', 'finished'], true) ? $S['phase'] : 'idle',
        'time_left_s' => max(0, min(600, (int) ($S['time_left_s'] ?? 0))),
        'lfs' => !empty($S['lfs']), 'race' => !empty($S['race']), 'car' => clean_name($S['car'] ?? ''),
        'prep' => ['running' => !empty($S['prep']['running'] ?? false), 'ok' => isset($S['prep']['ok']) ? (bool) $S['prep']['ok'] : null,
                   'last' => mb_substr((string) ($S['prep']['last'] ?? ''), 0, 120)],
        'lane' => ['name' => clean_name($lane['name'] ?? ''), 'distance_m' => max(0, min(20000, (int) ($lane['distance_m'] ?? 0))),
                   'finished' => !empty($lane['finished']), 'failed' => in_array($lane['failed'] ?? null, ['udarac', 'vrijeme'], true) ? $lane['failed'] : null,
                   'time_s' => isset($lane['time_s']) && is_numeric($lane['time_s']) ? round((float) $lane['time_s'], 2) : null,
                   'beat_santa' => !empty($lane['beat_santa'])],
        'santa_m' => max(0, min(20000, (int) ($S['santa_m'] ?? 0))),
        'level' => mb_substr((string) ($S['level'] ?? ''), 0, 8), 'levels' => $levels,
        'error' => mb_substr((string) ($S['error'] ?? ''), 0, 160),
    ];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $IN = json_decode((string) file_get_contents('php://input'), true) ?: [];

    // ---- operater s weba ----
    if (array_key_exists('op', $IN)) {
        if (!ok_secret(OP_SHA256 !== '' ? OP_SHA256 : KEY_SHA256, $IN['op'])) { usleep(400000); out(['ok' => false, 'error' => 'Kriva lozinka.'], 403); }
        if (!empty($IN['pair'])) {
            // uparivanje laptopa: samo ako je operater prijavljen ključem stanice (tada ga zna i može ga predati laptopu)
            if (!ok_secret(KEY_SHA256, $IN['op'])) out(['ok' => false, 'error' => 'Uparivanje radi samo s ključem stanice.'], 400);
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            row_put($pdo, 50, ['code' => hash('sha256', $code), 'key' => (string) $IN['op'], 'exp' => time() + 600, 'tries' => 0]);
            out(['ok' => true, 'code' => $code, 'valid_s' => 600]);
        }
        if (isset($IN['queue'])) {
            // red čekanja djece po stanici: add | remove | up | clear | take (prvi/odabrani ide na stazu = naredba "name")
            $Q = is_array($IN['queue']) ? $IN['queue'] : [];
            $s = station_of($Q['station'] ?? 0); $a = (string) ($Q['action'] ?? '');
            if (!$s || !in_array($a, ['add', 'remove', 'up', 'clear', 'take'], true)) out(['ok' => false, 'error' => 'Kriva naredba za red.'], 400);
            $list = json_decode((string) (row_get($pdo, 60 + $s)['data'] ?? ''), true) ?: [];
            $i = (int) ($Q['idx'] ?? 0); $sent = null;
            if ($a === 'add') {
                foreach (preg_split('/[\n,;]+/', (string) ($Q['name'] ?? '')) as $nm) { $nm = clean_name($nm); if ($nm !== '' && count($list) < 60) $list[] = $nm; }
            } elseif ($a === 'clear') { $list = []; }
            elseif (isset($list[$i])) {
                if ($a === 'up' && $i > 0) { [$list[$i - 1], $list[$i]] = [$list[$i], $list[$i - 1]]; }
                if ($a === 'remove') array_splice($list, $i, 1);
                if ($a === 'take') {
                    $sent = $list[$i]; array_splice($list, $i, 1);
                    $q = json_decode((string) (row_get($pdo, 30 + $s)['data'] ?? ''), true) ?: ['seq' => 0, 'cmds' => []];
                    $cmd = ['action' => 'name', 'name' => $sent, 'seq' => ++$q['seq'], 'at' => date('H:i:s')];
                    $q['cmds'] = array_slice(array_merge($q['cmds'], [$cmd]), -20);
                    row_put($pdo, 30 + $s, $q);
                }
            }
            $list = array_values($list);
            row_put($pdo, 60 + $s, $list);
            out(['ok' => true, 'queue' => $list, 'sent' => $sent]);
        }
        if (isset($IN['cmd'])) {
            $c = is_array($IN['cmd']) ? $IN['cmd'] : [];
            $s = station_of($c['station'] ?? 0); $a = (string) ($c['action'] ?? '');
            if (!$s || !in_array($a, ['name', 'start', 'stop', 'new', 'prepare', 'level'], true)) out(['ok' => false, 'error' => 'Kriva naredba.'], 400);
            $cmd = ['action' => $a];
            if ($a === 'name') $cmd['name'] = clean_name($c['name'] ?? '');
            if ($a === 'level') $cmd['level'] = mb_substr((string) ($c['level'] ?? ''), 0, 8);
            $q = json_decode((string) (row_get($pdo, 30 + $s)['data'] ?? ''), true) ?: ['seq' => 0, 'cmds' => []];
            $cmd['seq'] = ++$q['seq']; $cmd['at'] = date('H:i:s');
            $q['cmds'] = array_slice(array_merge($q['cmds'], [$cmd]), -20);
            row_put($pdo, 30 + $s, $q);
            out(['ok' => true, 'seq' => $cmd['seq']]);
        }
        $res = [];
        foreach (STATIONS as $s) {
            $r = row_get($pdo, 40 + $s);
            $res[] = ['station' => $s, 'online' => fresh($r, 8), 'seen' => $r['updated_at'] ?? null,
                      'state' => $r ? json_decode($r['data'], true) : null,
                      'queue' => json_decode((string) (row_get($pdo, 60 + $s)['data'] ?? ''), true) ?: []];
        }
        out(['ok' => true, 'version' => API_VERSION, 'stations' => $res]);
    }

    // ---- uparivanje: laptop pošalje {pair:"123456"} i jednom dobije ključ stanice ----
    if (array_key_exists('pair', $IN) && !array_key_exists('key', $IN)) {
        $r = row_get($pdo, 50); $d = $r ? (json_decode($r['data'], true) ?: []) : [];
        $given = preg_replace('/\D/', '', (string) $IN['pair']);
        if (!$d || ($d['exp'] ?? 0) < time() || ($d['tries'] ?? 0) >= 5) {
            if ($r) $pdo->prepare("DELETE FROM ericsson_board WHERE id = 50")->execute();
            usleep(400000); out(['ok' => false, 'error' => 'Nema važećeg koda. Napravi novi na operater stranici.'], 403);
        }
        if (!hash_equals((string) $d['code'], hash('sha256', $given))) {
            $d['tries'] = ($d['tries'] ?? 0) + 1; row_put($pdo, 50, $d);
            usleep(400000); out(['ok' => false, 'error' => 'Krivi kod.'], 403);
        }
        $pdo->prepare("DELETE FROM ericsson_board WHERE id = 50")->execute();
        out(['ok' => true, 'key' => $d['key']]);
    }

    // ---- stanica (laptop) ----
    if (!ok_secret(KEY_SHA256, $IN['key'] ?? '')) out(['ok' => false, 'error' => 'Krivi ključ.'], 403);
    $s = station_of($IN['station'] ?? 0);
    if (isset($IN['poll'])) {
        if (!$s) out(['ok' => false, 'error' => 'Treba station 1 ili 2.'], 400);
        $P = is_array($IN['poll']) ? $IN['poll'] : [];
        row_put($pdo, 40 + $s, clean_state($P['state'] ?? []));
        $q = json_decode((string) (row_get($pdo, 30 + $s)['data'] ?? ''), true) ?: ['seq' => 0, 'cmds' => []];
        $ack = (int) ($P['ack'] ?? -1);
        // ack < 0: laptop se tek upalio; stare naredbe se ne izvršavaju, samo javimo dokle je red
        $cmds = $ack < 0 ? [] : array_values(array_filter($q['cmds'], fn($c) => $c['seq'] > $ack));
        out(['ok' => true, 'seq' => $q['seq'], 'cmds' => $cmds]);
    }
    if (array_key_exists('live', $IN)) {
        $live = clean_live($IN['live']);
        row_put($pdo, $s ? 20 + $s : 2, $live);
        out(['ok' => true, 'live' => $live !== null]);
    }
    $rows = array_slice(rank_sort(clean_board($IN['board'] ?? [])), 0, MAX_ROWS);
    row_put($pdo, $s ? 10 + $s : 1, ['board' => $rows, 'finish_m' => (int) ($IN['finish_m'] ?? 0), 'santa_m' => (int) ($IN['santa_m'] ?? 0)]);
    out(['ok' => true, 'rows' => count($rows)]);
}

// ---- GET: javna ljestvica (spojene stanice) ----
$all = []; $fm = 0; $sm = 0; $upd = null;
foreach ([1, 11, 12] as $id) {
    $r = row_get($pdo, $id); if (!$r) continue;
    $d = json_decode($r['data'], true) ?: [];
    foreach ((array) ($d['board'] ?? []) as $x) $all[] = $x;
    $fm = $fm ?: (int) ($d['finish_m'] ?? 0); $sm = max($sm, (int) ($d['santa_m'] ?? 0));
    if ($upd === null || $r['updated_at'] > $upd) $upd = $r['updated_at'];
}
$best = [];                                    // jedan redak po nadimku: najbolja vožnja
foreach (rank_sort($all) as $x) { $k = mb_strtolower($x['name']); if (!isset($best[$k])) $best[$k] = $x; }
$lives = [];
foreach ([2, 21, 22] as $id) { $r = row_get($pdo, $id); if (fresh($r, 15) && ($l = json_decode($r['data'], true))) $lives[] = $l; }
$queues = [];                                  // javni zaslon: tko je sljedeći (samo nadimci, prvih 5)
foreach (STATIONS as $s) $queues[(string) $s] = array_slice(json_decode((string) (row_get($pdo, 60 + $s)['data'] ?? ''), true) ?: [], 0, 5);
out(['ok' => true, 'version' => API_VERSION, 'board' => array_slice(array_values($best), 0, MAX_ROWS), 'finish_m' => $fm, 'santa_m' => $sm,
     'updated' => $upd, 'live' => $lives[0] ?? null, 'lives' => $lives, 'queues' => $queues]);
