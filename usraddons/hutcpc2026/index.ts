import { Context, Handler, PRIV } from 'hydrooj';
import type { getRealnameInfo } from '../realname-superhut/index';

const opensAt = Date.parse('2026-11-19T00:00:00+08:00');
const closesAt = Date.parse('2026-11-28T00:00:00+08:00'); // Include the full 23:59 minute.
const config = require('./config.json') as { registrationUrl: string; volunteerUrl?: string };

function configuredUrl(key: keyof typeof config) {
    const url = config[key]?.trim() ?? '';
    if (url && (!URL.canParse(url) || new URL(url).protocol !== 'https:')) {
        throw new Error(`hutcpc2026/config.json 的 ${key} 需要填写完整的 HTTPS 地址`);
    }
    return url;
}

export function apply(ctx: Context) {
    const registrationUrl = configuredUrl('registrationUrl');
    const volunteerUrl = configuredUrl('volunteerUrl');
    class Hutcpc2026Handler extends Handler {
        noCheckPermView = true;

        async get() {
            const loggedIn = this.user.hasPriv(PRIV.PRIV_USER_PROFILE);
            const model: { getRealnameInfo: typeof getRealnameInfo } | undefined = global.Hydro.model.realnameSuperhut;
            const verified = loggedIn && !!model && !!await model.getRealnameInfo(this.user._id);
            const now = Date.now();
            const phase = now < opensAt ? 'upcoming' : now < closesAt ? 'open' : 'closed';
            const total = Math.max(0, Math.ceil(((phase === 'upcoming' ? opensAt : closesAt) - now) / 1000));
            const timer = [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60]
                .map((value) => String(value).padStart(2, '0'));
            this.response.addHeader('Cache-Control', 'private, no-store');
            this.response.template = 'hutcpc2026.html';
            this.response.body = {
                now, opensAt, closesAt, phase, timer, loggedIn, verified,
                loginUrl: this.url('user_login', { query: { redirect: this.url('hutcpc2026') } }),
                verifyUrl: loggedIn && model && !verified ? this.url('home_realname') : '',
                formUrl: phase === 'open' && verified ? registrationUrl : '',
                formConfigured: !!registrationUrl,
                volunteerUrl,
            };
        }
    }
    ctx.Route('hutcpc2026', '/hutcpc2026', Hutcpc2026Handler);
    ctx.i18n.load('zh', { hutcpc2026: 'HUTCPC 2026 比赛报名' });
}
