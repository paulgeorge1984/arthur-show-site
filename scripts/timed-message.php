<?php
// Static builds eventually replace the timed page with index.html. Hosts vary
// in which directory index they select, so either one must serve the article.
header('Cache-Control: no-store, max-age=0');
header('Content-Type: text/html; charset=utf-8');
$registry = json_decode((string) @file_get_contents(dirname(__DIR__) . '/release-times.json'), true)['releases'] ?? null;
$entry = $registry[hash('sha256', basename(__DIR__))] ?? null;
if ($entry === null && is_array($registry) && is_file(__DIR__ . '/index.html')) {
    readfile(__DIR__ . '/index.html');
    exit;
}
if (is_array($entry)) {
    header('X-Message-Release-At: ' . $entry['at']);
}
if (!is_array($entry) || time() < $entry['at'] || $entry['version'] !== '__CONTENT_SHA__') {
    http_response_code(404);
    echo 'ページが見つかりません。';
    exit;
}
$file = fopen(__FILE__, 'rb');
fseek($file, __COMPILER_HALT_OFFSET__);
fpassthru($file);
__halt_compiler();
