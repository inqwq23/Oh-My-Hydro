require('@hydrooj/register');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { PRIV } = require('@hydrooj/common');
require.cache[require.resolve('hydrooj')] = { exports: { Handler: class {}, PRIV } };
const { apply } = require('../index.ts');
const config = require('../config.json');

test('the registration link is supplied only to a verified user within the full Beijing registration window', async (t) => {
    const url = 'https://signup.example.test/event';
    t.mock.method(Date, 'now');
    const read = t.mock.fn(async () => null);
    global.Hydro = { model: { realnameSuperhut: { getRealnameInfo: read } } };
    config.registrationUrl = url;
    let Page;
    apply({ Route(name, path, handler) {
        assert.equal(path, '/hutcpc2026');
        Page = handler;
    }, i18n: { load() {} } });
    async function visit(time, loggedIn, verified) {
        Date.now.mock.mockImplementation(() => Date.parse(time));
        read.mock.mockImplementation(async () => verified ? { showRealName: false } : null);
        const page = new Page();
        page.response = { addHeader() {} };
        page.url = (name) => name;
        page.user = { _id: loggedIn ? 7 : 0, hasPriv: () => loggedIn };
        await page.get();
        return page.response.body;
    }
    const opens = '2026-11-19T00:00:00+08:00';
    assert.equal((await visit(opens, false, false)).formUrl, '');
    assert.equal(read.mock.callCount(), 0);
    assert.equal((await visit(opens, true, false)).formUrl, '');
    assert.deepEqual(read.mock.calls[0].arguments, [7]);
    assert.equal((await visit('2026-11-18T23:59:59+08:00', true, true)).formUrl, '');
    assert.equal((await visit(opens, true, true)).formUrl, url);
    assert.equal((await visit('2026-11-27T23:59:59.999+08:00', true, true)).formUrl, url);
    const closed = await visit('2026-11-28T00:00:00+08:00', true, true);
    assert.equal(closed.phase, 'closed');
    assert.equal(closed.formUrl, '');
    assert.deepEqual(closed.timer, ['00', '00', '00', '00']);
});
