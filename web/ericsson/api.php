<?php
// 🎅 Ericsson "Utrka s Djedom Mrazom" (19.12.2026.) - javna ljestvica.
// GET  -> {ok, board:[{name,distance_m,time_s,failed,beat_santa,at}], finish_m, santa_m, updated}
// Pravila: cilj finish_m (1500 m), tko prvi; time_s = vrijeme do cilja na stotinke; tko ne stigne u 90 s nema vremena (failed='vrijeme').
// POST {key, board, santa_m} -> zamijeni ljestvicu (šalje lokalni server.mjs nakon svake runde).
// POST {key, live:{...}|null} -> stanje runde uživo (svake 2 s dok runda traje); GET ga vraća kao "live" ako je mlađe od 15 s.
// GET ?ping -> {ok, api, version} bez baze (provjera da je stranica gore).
// Ključ je samo na računalu stanice (lokalno-web-kljuc.txt); ovdje je samo njegov sha256.
// Spremamo samo nadimak djeteta, metre i je li prestiglo Djeda - ništa drugo.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

const KEY_SHA256 = 'ZAMIJENI_SHA256_KLJUCA';
const MAX_ROWS = 60;

function out(array $x, int $code = 200): void { http_response_code($code); echo json_encode($x, JSON_UNESCAPED_UNICODE); exit; }

const API_VERSION = 2;
if (isset($_GET['ping'])) out(['ok' => true, 'api' => 'ericsson', 'version' => API_VERSION, 'time' => gmdate('c')]);

$ROOT = dirname(__DIR__, 2);
if (!is_file($ROOT . '/db-config.php')) out(['ok' => false, 'error' => 'Server nije podešen.'], 500);
require $ROOT . '/db-config.php';
try {
    $pdo = new PDO("mysql:host={$DB_HOST};dbname={$DB_NAME};charset=utf8mb4", $DB_USER, $DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (Throwable $e) { out(['ok' => false, 'error' => 'Baza trenutno nije dostupna.'], 503); }
$pdo->exec("CREATE TABLE IF NOT EXISTS ericsson_board (
    id TINYINT PRIMARY KEY, data MEDIUMTEXT NOT NULL, updated_at DATETIME NOT NULL
) DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci");
date_default_timezone_set('Europe/Zagreb');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $IN = json_decode((string) file_get_contents('php://input'), true) ?: [];
    if (!hash_equals(KEY_SHA256, hash('sha256', (string) ($IN['key'] ?? '')))) out(['ok' => false, 'error' => 'Krivi ključ.'], 403);
    if (array_key_exists('live', $IN)) {
        $L = is_array($IN['live']) ? $IN['live'] : null;
        $live = null;
        if ($L) {
            $kids = [];
            foreach (array_slice((array) ($L['kids'] ?? []), 0, 4) as $k) {
                if (!is_array($k)) continue;
                $n = mb_substr(trim(preg_replace('/[^\p{L}\p{N} ._\-!]/u', '', (string) ($k['name'] ?? ''))), 0, 16);
                if ($n === '') continue;
                $t = isset($k['time_s']) && is_numeric($k['time_s']) ? round((float) $k['time_s'], 2) : null;
                $kids[] = ['name' => $n, 'distance_m' => max(0, min(20000, (int) ($k['distance_m'] ?? 0))), 'finished' => !empty($k['finished']),
                           'failed' => in_array($k['failed'] ?? null, ['udarac', 'vrijeme'], true) ? $k['failed'] : null, 'time_s' => $t];
            }
            $live = ['phase' => in_array($L['phase'] ?? '', ['countdown', 'running'], true) ? $L['phase'] : 'running',
                     'time_left_s' => max(0, min(600, (int) ($L['time_left_s'] ?? 0))), 'finish_m' => (int) ($L['finish_m'] ?? 0),
                     'kids' => $kids, 'santa_m' => max(0, min(20000, (int) ($L['santa_m'] ?? 0))),
                     'santa_wait_s' => isset($L['santa_wait_s']) && is_numeric($L['santa_wait_s']) ? (int) $L['santa_wait_s'] : null];
        }
        $st = $pdo->prepare("REPLACE INTO ericsson_board (id, data, updated_at) VALUES (2, ?, ?)");
        $st->execute([json_encode($live, JSON_UNESCAPED_UNICODE), date('Y-m-d H:i:s')]);
        out(['ok' => true, 'live' => $live !== null]);
    }
    $rows = [];
    foreach (array_slice((array) ($IN['board'] ?? []), 0, 500) as $r) {
        if (!is_array($r)) continue;
        $name = trim(preg_replace('/[^\p{L}\p{N} ._\-!]/u', '', (string) ($r['name'] ?? '')));
        $name = mb_substr($name, 0, 16);
        $d = (int) ($r['distance_m'] ?? 0);
        if ($name === '' || $d < 0 || $d > 20000) continue;
        $t = isset($r['time_s']) && is_numeric($r['time_s']) ? round((float) $r['time_s'], 2) : null;
        if ($t !== null && ($t <= 0 || $t > 600)) $t = null;
        $f = in_array($r['failed'] ?? null, ['udarac', 'vrijeme'], true) ? $r['failed'] : null;
        $rows[] = ['name' => $name, 'distance_m' => $d, 'time_s' => $t, 'failed' => $f, 'beat_santa' => !empty($r['beat_santa']),
                   'at' => substr((string) ($r['at'] ?? ''), 0, 25)];
    }
    usort($rows, fn($a, $b) => [($a['time_s'] ?? INF), -$a['distance_m']] <=> [($b['time_s'] ?? INF), -$b['distance_m']]);
    $rows = array_slice($rows, 0, MAX_ROWS);
    $data = json_encode(['board' => $rows, 'finish_m' => (int) ($IN['finish_m'] ?? 0), 'santa_m' => (int) ($IN['santa_m'] ?? 0)], JSON_UNESCAPED_UNICODE);
    $st = $pdo->prepare("REPLACE INTO ericsson_board (id, data, updated_at) VALUES (1, ?, ?)");
    $st->execute([$data, date('Y-m-d H:i:s')]);
    out(['ok' => true, 'rows' => count($rows)]);
}

$row = $pdo->query("SELECT data, updated_at FROM ericsson_board WHERE id = 1")->fetch();
$d = $row ? (json_decode($row['data'], true) ?: []) : [];
$lr = $pdo->query("SELECT data, updated_at FROM ericsson_board WHERE id = 2")->fetch();
$live = ($lr && strtotime($lr['updated_at']) >= time() - 15) ? json_decode($lr['data'], true) : null;
out(['ok' => true, 'version' => API_VERSION, 'board' => $d['board'] ?? [], 'finish_m' => $d['finish_m'] ?? 0, 'santa_m' => $d['santa_m'] ?? 0,
     'updated' => $row['updated_at'] ?? null, 'live' => $live]);
