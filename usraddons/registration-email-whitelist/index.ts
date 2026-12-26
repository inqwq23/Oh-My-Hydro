import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Context, Handler } from 'hydrooj';
import {
    CreateError as defineError, ForbiddenError, Types, ValidationError,
} from 'hydrooj';

const message = 'Registration with this email is not allowed.';
const RegistrationEmailDomainError = defineError('RegistrationEmailDomainError', ForbiddenError, message);
const [convertEmail, validateEmail] = Types.Email;

export const inject = ['i18n'];

type RegistrationWithCodeHandler = Handler & {
    tdoc: { identity: { provider: string }, mail?: unknown };
};

function getMailDomain(mail: unknown) {
    if (typeof mail !== 'string' || !validateEmail(mail)) return null;
    return convertEmail(mail).split('@')[1].toLowerCase();
}

function loadWhitelist(ctx: Context) {
    const file = join(__dirname, 'config.json');
    try {
        const config = JSON.parse(readFileSync(file, 'utf8')) as { whitelist?: unknown } | null;
        if (!Array.isArray(config?.whitelist)) throw new TypeError('Invalid whitelist');
        return new Set(config.whitelist.map((entry: unknown) => {
            const domain = typeof entry === 'string' && getMailDomain(`user@${entry.trim()}`);
            if (!domain) throw new TypeError('Invalid email domain');
            return domain;
        }));
    } catch {
        ctx.logger.error('Cannot load registration-email-whitelist config from %s. Email registration is blocked.', file);
        return new Set<string>();
    }
}

export function apply(ctx: Context) {
    const whitelist = loadWhitelist(ctx);
    ctx.i18n.load('zh', { [message]: '不允许使用此邮箱注册。请使用常见邮箱。' });

    ctx.on('handler/before/UserRegister#post', (handler: Handler) => {
        const domain = getMailDomain(handler.request.body?.mail);
        if (!domain) throw new ValidationError('mail');
        if (!whitelist.has(domain)) throw new RegistrationEmailDomainError();
    });

    ctx.on('handler/before/UserRegisterWithCode#post', (handler: RegistrationWithCodeHandler) => {
        const { tdoc } = handler;
        if (tdoc.identity.provider !== 'mail') return;
        const domain = getMailDomain(tdoc.mail);
        if (!domain || !whitelist.has(domain)) throw new RegistrationEmailDomainError();
    });
}
