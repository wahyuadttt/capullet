import { useCallback, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FiUser, FiLock, FiEye, FiEyeOff, FiArrowLeft, FiArrowRight, FiShield, FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../../components/common/AuthContext';
import { useToast } from '../../components/common/ToastContext';
import { Field } from '../../components/common/Form';
import { STORE } from '../../utils/config';
import loginImg from '../../assets/login.jpg';
import { btn, inputBare, inputIconWrap, squareBtn } from '../../utils/ui';

const makeCaptcha = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

/**
 * Use case: Login (Admin) – nama pengguna, kata sandi, dan kode keamanan.
 * Catatan: kode keamanan di sini dicek di sisi browser; di backend nanti sebaiknya
 * dibuat & divalidasi server (atau diganti reCAPTCHA) + rate limit login.
 */
export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '', captcha: '' });
  const [captcha, setCaptcha] = useState(makeCaptcha);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const refreshCaptcha = useCallback(() => {
    setCaptcha(makeCaptcha());
    setForm((f) => ({ ...f, captcha: '' }));
  }, []);

  if (isAuthenticated) return <Navigate to="/admin" replace />;

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.username.trim()) errs.username = 'Nama pengguna wajib diisi';
    if (!form.password) errs.password = 'Kata sandi wajib diisi';
    if (!form.captcha.trim()) errs.captcha = 'Ketik kode keamanan';
    else if (form.captcha.trim().toUpperCase() !== captcha) errs.captcha = 'Kode keamanan tidak sesuai';
    setErrors(errs);
    setError('');
    if (Object.keys(errs).length) {
      if (errs.captcha && form.captcha) refreshCaptcha();
      return;
    }

    setLoading(true);
    try {
      const user = await login(form.username.trim(), form.password);
      toast.success(`Selamat datang, ${user.name}!`);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center bg-[linear-gradient(180deg,var(--color-sky)_0%,#d6f0ff_40%,var(--color-bg)_40%)] px-4 pt-3 pb-6 lg:justify-center lg:bg-[linear-gradient(90deg,var(--color-sky)_0%,#d6f0ff_50%,var(--color-bg)_50%)] lg:p-6">
      <div className="flex w-full max-w-[420px] flex-1 flex-col items-center lg:grid lg:max-w-[960px] lg:flex-none lg:grid-cols-[1fr_420px] lg:items-center lg:gap-x-20">
        <Link to="/" className="inline-flex h-[34px] items-center gap-1.5 self-start rounded-[17px] bg-white/60 px-3.5 text-xs font-bold text-navy lg:col-span-full">
          <FiArrowLeft /> Kembali
        </Link>

        <div className="flex flex-col items-center">
          <span className="mt-4 rounded-xl bg-white px-3 py-1.5 shadow-sm">
            <img src="/logo.png" alt={STORE.name} className="h-[30px] w-[76px] object-contain" />
          </span>
          <img
            className="mt-3 mb-2.5 size-[150px] rounded-[20px] object-cover shadow-soft lg:size-[280px] lg:rounded-[28px]"
            src={loginImg}
            alt="Produk Keripik Mustofa Usus Capullet"
          />
        </div>

        <form className="w-full rounded-[20px] bg-white px-4 py-[18px] shadow-soft lg:px-6 lg:py-7" onSubmit={submit} noValidate>
          <h1 className="text-xl font-extrabold">Selamat Datang Admin!</h1>
          <p className="mb-3.5 text-xs text-muted">Silakan masuk untuk melanjutkan.</p>

          {error && <div className="mb-3 rounded-xl bg-danger-soft px-3 py-2.5 text-xs text-danger">{error}</div>}

          <Field label="Nama Pengguna" error={errors.username} htmlFor="login-user">
            <div className={inputIconWrap}>
              <FiUser aria-hidden />
              <input className={inputBare} id="login-user" autoComplete="username" value={form.username} onChange={(e) => set('username', e.target.value)} placeholder="Masukkan username" />
            </div>
          </Field>
          <Field label="Kata Sandi" error={errors.password} htmlFor="login-password">
            <div className={inputIconWrap}>
              <FiLock aria-hidden />
              <input
                className={inputBare}
                id="login-password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                placeholder="Masukkan kata sandi"
              />
              <button type="button" className="grid border-0 bg-transparent p-1 text-base text-subtle" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Sembunyikan sandi' : 'Tampilkan sandi'}>
                {showPw ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </Field>
          <Field label="Kode Keamanan" error={errors.captcha} htmlFor="login-captcha">
            <div className="mb-2 flex gap-2">
              <div
                className="grid h-11 flex-1 place-items-center rounded-xl bg-sky-soft bg-[repeating-linear-gradient(-35deg,transparent_0_9px,rgb(28_143_204/0.08)_9px_11px)] text-xl font-extrabold tracking-[8px] text-navy italic select-none"
                aria-label={`Kode keamanan: ${captcha.split('').join(' ')}`}
                data-captcha
              >
                {captcha}
              </div>
              <button type="button" className={squareBtn('border-0 bg-sky-soft')} onClick={refreshCaptcha} aria-label="Ganti kode">
                <FiRefreshCw />
              </button>
            </div>
            <div className={inputIconWrap}>
              <FiShield aria-hidden />
              <input
                className={inputBare + ' uppercase'}
                id="login-captcha"
                value={form.captcha}
                onChange={(e) => set('captcha', e.target.value.toUpperCase())}
                placeholder="KETIK KODE"
                autoComplete="off"
                maxLength={5}
              />
            </div>
          </Field>

          <button type="submit" className={btn('dark', 'lg', 'mt-1 w-full')} disabled={loading}>
            {loading ? 'Memproses…' : 'Masuk'} <FiArrowRight />
          </button>

        </form>

        <p className="mt-auto pt-6 text-[10px] text-subtle lg:col-span-full lg:text-center">© {new Date().getFullYear()} Capullet. All rights reserved.</p>
      </div>
    </div>
  );
}
