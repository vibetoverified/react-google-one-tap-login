import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as core from '../src/core';
import { CLAIMS, fakeToken, installFakeGoogle } from './fake-google';

beforeEach(() => core.__resetForTests());
afterEach(() => {
  delete window.google;
  document.head.innerHTML = '';
});

describe('decodeCredential', () => {
  it('reads the claims, including non-ASCII names', () => {
    expect(core.decodeCredential(fakeToken(CLAIMS))).toMatchObject({ sub: '1234567890', name: 'Zoë Ünal' });
  });
  it('rejects something that is not a JWT', () => {
    expect(() => core.decodeCredential('nope')).toThrow(/three/);
  });
  it('gives v1 users the same fields plus the credential', () => {
    const credential = fakeToken(CLAIMS);
    const r = core.toSuccessResponse({ credential, select_by: 'user' });
    expect(r).toMatchObject({ email: 'zoe@example.com', locale: 'en', local: 'en', credential, select_by: 'user' });
  });
});

describe('initialize', () => {
  it('requires client_id and a loaded script', () => {
    expect(() => core.initialize({ client_id: 'a' })).toThrow(/not loaded/);
    installFakeGoogle();
    expect(() => core.initialize({ client_id: '' })).toThrow(/client_id/);
  });

  it('initializes once per config, again when it changes', () => {
    const g = installFakeGoogle();
    core.initialize({ client_id: 'a', auto_select: true });
    core.initialize({ auto_select: true, client_id: 'a' });
    expect(g.id.initialize).toHaveBeenCalledTimes(1);
    core.initialize({ client_id: 'a', auto_select: false });
    expect(g.id.initialize).toHaveBeenCalledTimes(2);
  });

  it("passes the user's own callback straight to Google (v1 behaviour)", () => {
    const g = installFakeGoogle();
    const callback = vi.fn();
    core.initialize({ client_id: 'a', callback });
    expect(g.config?.callback).toBe(callback);
  });

  it('resolves whenInitialized whether asked before or after', async () => {
    installFakeGoogle();
    const before = core.whenInitialized();
    core.initialize({ client_id: 'a' });
    await expect(before).resolves.toBeUndefined();
    await expect(core.whenInitialized()).resolves.toBeUndefined();
  });
});

describe('credential routing', () => {
  it('sends each credential to the most recent listener only', () => {
    const g = installFakeGoogle();
    core.initialize({ client_id: 'a' });
    const first = vi.fn();
    const second = vi.fn();
    core.addCredentialListener(first);
    const remove = core.addCredentialListener(second);
    g.signIn({ credential: 'x' });
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    remove();
    g.signIn({ credential: 'y' });
    expect(first).toHaveBeenCalledWith({ credential: 'y' });
  });

  it('calls onCredential and onSuccess, or onError for a bad token', () => {
    const onSuccess = vi.fn();
    const onCredential = vi.fn();
    const onError = vi.fn();
    const credential = fakeToken(CLAIMS);
    core.handleCredential({ credential }, { onSuccess, onCredential, onError });
    expect(onCredential).toHaveBeenCalledWith(credential, { credential });
    expect(onSuccess.mock.calls[0][0]).toMatchObject({ sub: '1234567890', credential });
    core.handleCredential({ credential: 'bad' }, { onSuccess, onError });
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

describe('sign-out and revoke', () => {
  it('does nothing before the script loads', async () => {
    expect(() => core.signOut()).not.toThrow();
    await expect(core.revoke('a@b.c')).resolves.toMatchObject({ successful: false });
  });
  it('calls Google once loaded', async () => {
    const g = installFakeGoogle();
    core.signOut();
    expect(g.id.disableAutoSelect).toHaveBeenCalled();
    await expect(core.revoke('a@b.c')).resolves.toEqual({ successful: true });
  });
});

describe('loadGsiScript', () => {
  it('adds one script tag with the CSP nonce and resolves on load', async () => {
    const a = core.loadGsiScript({ nonce: 'abc' });
    const b = core.loadGsiScript();
    const tags = document.head.querySelectorAll(`script[src="${core.GSI_SCRIPT_URL}"]`);
    expect(tags).toHaveLength(1);
    expect((tags[0] as HTMLScriptElement).nonce).toBe('abc');
    tags[0].dispatchEvent(new Event('load'));
    await expect(Promise.all([a, b])).resolves.toBeTruthy();
  });

  it('rejects when the script fails, then tries again', async () => {
    const a = core.loadGsiScript();
    document.head.querySelector('script')!.dispatchEvent(new Event('error'));
    await expect(a).rejects.toThrow(/Couldn't load/);
    expect(document.head.querySelector('script')).toBeNull();
    core.loadGsiScript();
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
  });

  it('resolves at once when Google is already on the page', async () => {
    installFakeGoogle();
    await expect(core.loadGsiScript()).resolves.toBeUndefined();
    expect(document.head.querySelector('script')).toBeNull();
  });
});

describe('listener priority', () => {
  it('gives a higher-priority listener (a button with its own handlers) the credential', () => {
    const g = installFakeGoogle();
    core.initialize({ client_id: 'a' });
    const button = vi.fn();
    const oneTap = vi.fn();
    core.addCredentialListener(button, 1);
    core.addCredentialListener(oneTap); // added later, but lower priority
    g.signIn({ credential: 'x' });
    expect(button).toHaveBeenCalledTimes(1);
    expect(oneTap).not.toHaveBeenCalled();
  });
});
