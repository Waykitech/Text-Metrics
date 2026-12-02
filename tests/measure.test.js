'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'static-files', 'text-metrics.js'), 'utf8');
const sandbox = { TextEncoder: TextEncoder };
vm.runInNewContext(source + '\nthis.textMetrics = textMetrics;', sandbox);
const T = sandbox.textMetrics;

const noEncoder = {};
vm.runInNewContext(source + '\nthis.textMetrics = textMetrics;', noEncoder);
const T2 = noEncoder.textMetrics;

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        passed++;
    } catch (e) {
        failed++;
        console.log('FAIL ' + name + '\n  ' + e.message);
    }
}

function m(text) {
    return JSON.parse(JSON.stringify(T.measure(text)));
}

test('empty', () => assert.deepStrictEqual(m(''), { characters: 0, words: 0, lines: 0, bytes: 0 }));
test('null', () => assert.deepStrictEqual(m(null), { characters: 0, words: 0, lines: 0, bytes: 0 }));
test('undefined', () => assert.deepStrictEqual(m(undefined), { characters: 0, words: 0, lines: 0, bytes: 0 }));
test('number', () => assert.strictEqual(m(123).characters, 3));
test('simple', () => assert.deepStrictEqual(m('hello world'), { characters: 11, words: 2, lines: 1, bytes: 11 }));
test('spaces only', () => assert.deepStrictEqual(m('   '), { characters: 3, words: 0, lines: 1, bytes: 3 }));
test('words with tabs and newlines', () => assert.strictEqual(m(' a\tb\n\nc  ').words, 3));
test('lines LF', () => assert.strictEqual(m('a\nb\nc').lines, 3));
test('lines CRLF', () => assert.strictEqual(m('a\r\nb').lines, 2));
test('lines CR', () => assert.strictEqual(m('a\rb').lines, 2));
test('trailing newline counts a line', () => assert.strictEqual(m('a\n').lines, 2));
test('accent bytes', () => assert.deepStrictEqual(m('caf\u00E9'), { characters: 4, words: 1, lines: 1, bytes: 5 }));
test('euro bytes', () => assert.strictEqual(m('\u20AC').bytes, 3));
test('emoji counts as one character', () => assert.deepStrictEqual(m('\uD83D\uDE00'), { characters: 1, words: 1, lines: 1, bytes: 4 }));
test('fallback bytes ascii', () => assert.strictEqual(T2.measure('abc').bytes, 3));
test('fallback bytes accent', () => assert.strictEqual(T2.measure('\u00F1').bytes, 2));
test('fallback bytes euro', () => assert.strictEqual(T2.measure('\u20AC').bytes, 3));
test('fallback bytes emoji', () => assert.strictEqual(T2.measure('a\uD83D\uDE00').bytes, 5));

test('status none without max', () => assert.strictEqual(T.getStatus(50, 0, 80), 'none'));
test('status ok', () => assert.strictEqual(T.getStatus(79, 100, 80), 'ok'));
test('status warning at threshold', () => assert.strictEqual(T.getStatus(80, 100, 80), 'warning'));
test('status limit', () => assert.strictEqual(T.getStatus(100, 100, 80), 'limit'));
test('status over', () => assert.strictEqual(T.getStatus(101, 100, 80), 'over'));
test('status threshold 0 disables warning', () => assert.strictEqual(T.getStatus(99, 100, 0), 'ok'));
test('status threshold 100 disables warning', () => assert.strictEqual(T.getStatus(99, 100, 100), 'ok'));
test('status threshold fraction', () => assert.strictEqual(T.getStatus(3, 7, 40), 'warning'));
test('status string threshold', () => assert.strictEqual(T.getStatus(9, 10, '90'), 'warning'));

test('resolve defaults', () => assert.deepStrictEqual(JSON.parse(JSON.stringify(T.resolveSettings(null))), {
    showCharacters: false, showWords: false, showLines: false, showBytes: false,
    maxCharacters: 0, warningThreshold: 80, enforceLimit: false
}));
test('resolve Y flags and strings', () => {
    const s = T.resolveSettings({ showCharacters: 'Y', showWords: true, showLines: 'N', maxCharacters: '250', warningThreshold: '90', enforceLimit: 'Y' });
    assert.strictEqual(s.showCharacters, true);
    assert.strictEqual(s.showWords, true);
    assert.strictEqual(s.showLines, false);
    assert.strictEqual(s.maxCharacters, 250);
    assert.strictEqual(s.warningThreshold, 90);
    assert.strictEqual(s.enforceLimit, true);
});
test('resolve negative max is 0', () => assert.strictEqual(T.resolveSettings({ maxCharacters: -5 }).maxCharacters, 0));
test('resolve null max is 0', () => assert.strictEqual(T.resolveSettings({ maxCharacters: null }).maxCharacters, 0));
test('resolve empty threshold is 80', () => assert.strictEqual(T.resolveSettings({ warningThreshold: '' }).warningThreshold, 80));

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
