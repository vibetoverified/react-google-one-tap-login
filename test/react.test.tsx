import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GoogleOneTapLogin, { GoogleSignInButton, useGoogleOneTapLogin } from '../src/index';
import { __resetForTests } from '../src/core';
import { GoogleLogin, GoogleLogout } from '../src/react-google-login';
import { CLAIMS, fakeToken, installFakeGoogle } from './fake-google';

const config = { client_id: 'client.apps.googleusercontent.com' };
let g: ReturnType<typeof installFakeGoogle>;

beforeEach(() => {
  __resetForTests();
  g = installFakeGoogle();
  vi.spyOn(console, 'info').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  delete window.google;
  vi.restoreAllMocks();
});

describe('GoogleOneTapLogin (v1 API)', () => {
  it('initializes, shows the prompt and renders its children', async () => {
    render(
      <GoogleOneTapLogin googleAccountConfigs={config}>
        <p>child</p>
      </GoogleOneTapLogin>,
    );
    expect(screen.getByText('child')).toBeTruthy();
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    expect(g.id.initialize).toHaveBeenCalledTimes(1);
    expect(g.config?.client_id).toBe(config.client_id);
  });

  it('gives onSuccess the profile plus the credential, without calling tokeninfo', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const onSuccess = vi.fn();
    const onCredential = vi.fn();
    render(<GoogleOneTapLogin googleAccountConfigs={config} onSuccess={onSuccess} onCredential={onCredential} />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    const credential = fakeToken(CLAIMS);
    act(() => g.signIn({ credential, select_by: 'user_1tap' }));
    expect(onSuccess.mock.calls[0][0]).toMatchObject({ email: 'zoe@example.com', credential, local: 'en' });
    expect(onCredential).toHaveBeenCalledWith(credential, { credential, select_by: 'user_1tap' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('passes prompt notifications to onPromptMoment', async () => {
    const onPromptMoment = vi.fn();
    render(<GoogleOneTapLogin googleAccountConfigs={config} onPromptMoment={onPromptMoment} />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    const n = { getMomentType: () => 'dismissed' } as never;
    g.moment(n);
    expect(onPromptMoment).toHaveBeenCalledWith(n);
  });

  it('prompts without a listener when onPromptMoment is not set (no FedCM warning)', async () => {
    render(<GoogleOneTapLogin googleAccountConfigs={config} />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    expect(g.id.prompt.mock.calls[0][0]).toBeUndefined();
  });

  it("doesn't prompt while disabled, and closes the prompt when disabled turns on", async () => {
    const { rerender } = render(<GoogleOneTapLogin googleAccountConfigs={config} disabled />);
    await waitFor(() => expect(g.id.initialize).toHaveBeenCalled());
    expect(g.id.prompt).not.toHaveBeenCalled();
    rerender(<GoogleOneTapLogin googleAccountConfigs={config} />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalledTimes(1));
    rerender(<GoogleOneTapLogin googleAccountConfigs={config} disabled disableCancelOnUnmount />);
    expect(g.id.cancel).toHaveBeenCalledTimes(1);
  });

  it('cancels on unmount unless disableCancelOnUnmount', async () => {
    const a = render(<GoogleOneTapLogin googleAccountConfigs={config} />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    a.unmount();
    expect(g.id.cancel).toHaveBeenCalledTimes(1);
    const b = render(<GoogleOneTapLogin googleAccountConfigs={config} disableCancelOnUnmount />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalledTimes(2));
    b.unmount();
    expect(g.id.cancel).toHaveBeenCalledTimes(1);
  });

  it('initializes once in StrictMode and again only when the config changes', async () => {
    const { rerender } = render(
      <StrictMode>
        <GoogleOneTapLogin googleAccountConfigs={{ ...config }} onSuccess={() => {}} />
      </StrictMode>,
    );
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    rerender(
      <StrictMode>
        <GoogleOneTapLogin googleAccountConfigs={{ ...config }} onSuccess={() => {}} />
      </StrictMode>,
    );
    expect(g.id.initialize).toHaveBeenCalledTimes(1);
    rerender(
      <StrictMode>
        <GoogleOneTapLogin googleAccountConfigs={{ ...config, auto_select: true }} />
      </StrictMode>,
    );
    await waitFor(() => expect(g.id.initialize).toHaveBeenCalledTimes(2));
  });

  it('reports a missing client_id through onError', async () => {
    const onError = vi.fn();
    render(<GoogleOneTapLogin googleAccountConfigs={{ client_id: '' }} onError={onError} />);
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(String(onError.mock.calls[0][0])).toMatch(/client_id/);
  });
});

describe('useGoogleOneTapLogin', () => {
  it('returns ready once initialized', async () => {
    const seen: boolean[] = [];
    function Probe() {
      seen.push(useGoogleOneTapLogin({ googleAccountConfigs: config }).ready);
      return null;
    }
    render(<Probe />);
    await waitFor(() => expect(seen[seen.length - 1]).toBe(true));
    expect(seen[0]).toBe(false);
  });
});

describe('GoogleSignInButton', () => {
  it('renders Google’s button with the given look', async () => {
    render(<GoogleSignInButton googleAccountConfigs={config} buttonConfig={{ theme: 'filled_blue', size: 'medium' }} />);
    await waitFor(() => expect(g.id.renderButton).toHaveBeenCalled());
    expect(g.id.renderButton.mock.calls[0][1]).toEqual({ type: 'standard', theme: 'filled_blue', size: 'medium' });
    expect(screen.getByRole('button').textContent).toBe('Sign in with Google');
  });

  it('waits for One Tap to initialize when it has no config of its own', async () => {
    render(
      <>
        <GoogleSignInButton />
        <GoogleOneTapLogin googleAccountConfigs={config} />
      </>,
    );
    await waitFor(() => expect(g.id.renderButton).toHaveBeenCalled());
    expect(g.id.initialize).toHaveBeenCalledTimes(1);
  });

  it("sends credentials to the button's own handlers when it has some", async () => {
    const oneTap = vi.fn();
    const button = vi.fn();
    render(
      <GoogleOneTapLogin googleAccountConfigs={config} onCredential={oneTap}>
        <GoogleSignInButton onCredential={button} />
      </GoogleOneTapLogin>,
    );
    await waitFor(() => expect(g.id.renderButton).toHaveBeenCalled());
    act(() => g.signIn({ credential: fakeToken(CLAIMS), select_by: 'btn' }));
    expect(button).toHaveBeenCalledTimes(1);
    expect(oneTap).not.toHaveBeenCalled();
  });
});

describe('react-google-login compatibility', () => {
  it('GoogleLogin gives tokenId, googleId and profileObj like before', async () => {
    const onSuccess = vi.fn();
    render(<GoogleLogin clientId="client.apps.googleusercontent.com" onSuccess={onSuccess} theme="dark" />);
    await waitFor(() => expect(g.id.renderButton).toHaveBeenCalled());
    expect(g.id.renderButton.mock.calls[0][1]).toMatchObject({ theme: 'filled_black' });
    expect(g.id.prompt).not.toHaveBeenCalled(); // One Tap only with isSignedIn
    const credential = fakeToken(CLAIMS);
    act(() => g.signIn({ credential }));
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess.mock.calls[0][0]).toMatchObject({
      tokenId: credential,
      googleId: '1234567890',
      profileObj: { email: 'zoe@example.com', givenName: 'Zoë', imageUrl: 'https://example.com/p.png' },
      tokenObj: { id_token: credential, expires_at: CLAIMS.exp * 1000 },
    });
  });

  it('GoogleLogin with isSignedIn also shows One Tap with auto-select', async () => {
    render(<GoogleLogin clientId="c" isSignedIn hostedDomain="example.com" />);
    await waitFor(() => expect(g.id.prompt).toHaveBeenCalled());
    expect(g.config).toMatchObject({ client_id: 'c', auto_select: true, hd: 'example.com' });
  });

  it('GoogleLogin reports a bad token through onFailure', async () => {
    const onFailure = vi.fn();
    render(<GoogleLogin clientId="c" onFailure={onFailure} />);
    await waitFor(() => expect(g.id.renderButton).toHaveBeenCalled());
    act(() => g.signIn({ credential: 'bad' }));
    expect(onFailure.mock.calls[0][0]).toMatchObject({ error: expect.any(String) });
  });

  it('GoogleLogout turns off auto-select and calls onLogoutSuccess', () => {
    const onLogoutSuccess = vi.fn();
    render(<GoogleLogout onLogoutSuccess={onLogoutSuccess} />);
    act(() => screen.getByRole('button', { name: 'Logout' }).click());
    expect(g.id.disableAutoSelect).toHaveBeenCalled();
    expect(onLogoutSuccess).toHaveBeenCalled();
  });
});
