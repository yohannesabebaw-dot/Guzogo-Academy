import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { DEMO_ACCEPT_ANY_6_DIGIT_OTP } from '../../services/auth';
import { UserRole } from '../../types/lms';
import { sanitizeEmailInput, validateEmail } from '../../utils/emailValidation';

const GuzoGoLogoOnly: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div className="rounded-2xl bg-[#EFC61D] px-8 py-6 shadow-[0_24px_60px_rgba(8,7,35,0.35)] flex items-center justify-center">
        <img
          src="/images/guzogo-logo.png"
          alt="GuzoGo"
          onError={() => setImgFailed(true)}
          className="max-w-[220px] sm:max-w-[260px] w-full max-h-40 object-contain select-none"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 260 110"
      className="max-w-[220px] sm:max-w-[260px] w-full h-auto select-none"
      role="img"
      aria-label="GuzoGo"
    >
      <text
        x="16"
        y="76"
        fill="#EFC61D"
        fontFamily="'Plus Jakarta Sans', 'Inter', Georgia, serif"
        fontSize="64"
        fontWeight="800"
        fontStyle="italic"
        letterSpacing="-2"
      >
        Guzo
      </text>
      <text
        x="176"
        y="98"
        fill="#EFC61D"
        fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
        fontSize="24"
        fontWeight="800"
        letterSpacing="1"
      >
        GO
      </text>
    </svg>
  );
};

export const LoginPage: React.FC = () => {
  const { requestOtp, verifyOtp } = useLms();

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [detectedRole, setDetectedRole] = useState<UserRole | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const otpInputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = window.setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendSeconds]);

  useEffect(() => {
    if (step === 'otp') {
      window.setTimeout(() => otpInputsRef.current[0]?.focus(), 60);
    }
  }, [step]);

  const emailCheck = validateEmail(email);
  const isEmailSyntaxValid = emailCheck.valid;
  const inlineEmailError =
    emailTouched && email.length > 0 && !emailCheck.valid ? emailCheck.error : null;
  const otpCode = otpDigits.join('');
  const isOtpComplete = /^\d{6}$/.test(otpCode);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailTouched(true);
    const sanitized = sanitizeEmailInput(email);
    setEmail(sanitized);
    if (!emailCheck.valid || isSubmitting) {
      if (!emailCheck.valid && emailCheck.error) {
        setErrorMsg(emailCheck.error);
      }
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);

    const res = await requestOtp(emailCheck.normalized);
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }

    setVerifiedEmail(res.email);
    setDetectedRole(res.detectedRole);
    setOtpDigits(['', '', '', '', '', '']);
    setResendSeconds(30);
    setStep('otp');
  };

  const handleResend = async () => {
    if (resendSeconds > 0 || isSubmitting || !verifiedEmail) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    const res = await requestOtp(verifiedEmail);
    setIsSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setResendSeconds(30);
    setOtpDigits(['', '', '', '', '', '']);
    setInfoMsg(`A fresh 6-digit code has been dispatched to ${res.email}.`);
    otpInputsRef.current[0]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOtpComplete || isSubmitting) return;

    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);

    const res = await verifyOtp(verifiedEmail, otpCode);
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.message);
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    setErrorMsg(null);

    if (!clean) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }

    // Handle multi-digit input (e.g. mobile autofill)
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        chars.forEach((ch, offset) => {
          if (idx + offset < 6) next[idx + offset] = ch;
        });
        return next;
      });
      const focusTarget = Math.min(5, idx + chars.length);
      otpInputsRef.current[focusTarget]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
    if (idx < 5) {
      otpInputsRef.current[idx + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (otpDigits[idx]) {
        setOtpDigits((prev) => {
          const next = [...prev];
          next[idx] = '';
          return next;
        });
      } else if (idx > 0) {
        setOtpDigits((prev) => {
          const next = [...prev];
          next[idx - 1] = '';
          return next;
        });
        otpInputsRef.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      otpInputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      otpInputsRef.current[idx + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const digits = pasted.split('');
    setOtpDigits([
      digits[0] || '',
      digits[1] || '',
      digits[2] || '',
      digits[3] || '',
      digits[4] || '',
      digits[5] || '',
    ]);
    const targetIdx = Math.min(5, digits.length - 1);
    otpInputsRef.current[Math.max(0, targetIdx)]?.focus();
  };

  const handleChangeEmail = () => {
    setStep('email');
    setOtpDigits(['', '', '', '', '', '']);
    setEmailTouched(false);
    setErrorMsg(null);
    setInfoMsg(null);
    setDetectedRole(null);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F9FC]">
      {/* Left 50% Panel — Solid Deep Blue Brand Logo Only */}
      <div className="lg:w-1/2 bg-[#1E1C67] flex items-center justify-center px-8 py-14 lg:min-h-screen">
        <GuzoGoLogoOnly />
      </div>

      {/* Right 50% Panel — Clean Sign-On Card */}
      <div className="lg:w-1/2 flex-1 flex items-center justify-center px-5 py-10 sm:px-10 bg-[#F8F9FC]">
        <div className="w-full max-w-[420px] rounded-2xl bg-white border border-[#1E1C67]/10 shadow-[0_20px_50px_rgba(30,28,103,0.08)] overflow-hidden">
          {/* Card Gradient Header */}
          <div className="bg-gradient-to-b from-[#1E1C67] to-[#14124A] px-7 py-8 text-center">
            <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-5 h-5 text-[#EFC61D]" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Learning Management System
            </h1>
            <p className="mt-1.5 text-sm text-white/80 leading-relaxed">
              Write your email address to sign in with a one-time code
            </p>
          </div>

          {/* Card Body */}
          <div className="p-7 sm:p-8 bg-white">
            {step === 'email' ? (
              <form onSubmit={handleSendOtp} className="space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="login-email-input"
                    className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#1E1C67]/75 mb-2.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#1E1C67]" />
                    <span>WRITE YOUR EMAIL ADDRESS</span>
                  </label>
                  <input
                    id="login-email-input"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    aria-invalid={Boolean(inlineEmailError)}
                    value={email}
                    onChange={(e) => {
                      setEmail(sanitizeEmailInput(e.target.value));
                      if (errorMsg) setErrorMsg(null);
                    }}
                    onBlur={() => {
                      setEmailTouched(true);
                      setEmail((prev) => sanitizeEmailInput(prev));
                    }}
                    placeholder="name@guzogo.com or your registered email"
                    className={`w-full px-4 py-3.5 rounded-xl border bg-white text-[15px] text-brand-ink placeholder:text-brand-muted/65 focus:outline-none focus:ring-2 transition-all ${
                      inlineEmailError
                        ? 'border-[#1E1C67] focus:border-[#1E1C67] focus:ring-[#1E1C67]/20'
                        : 'border-[#1E1C67]/20 focus:border-[#1E1C67] focus:ring-[#1E1C67]/15'
                    }`}
                  />

                  {inlineEmailError && (
                    <p className="mt-2 text-xs font-semibold text-[#1E1C67] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{inlineEmailError}</span>
                    </p>
                  )}

                  {!inlineEmailError && emailCheck.hint && (
                    <div className="mt-2 text-xs text-brand-muted flex items-center justify-between gap-2">
                      <span>{emailCheck.hint}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const fixedDomain = emailCheck.hint!
                            .replace('Did you mean @', '')
                            .replace('?', '');
                          const [local] = emailCheck.sanitized.split('@');
                          setEmail(`${local}@${fixedDomain}`);
                        }}
                        className="font-bold text-[#1E1C67] underline shrink-0"
                      >
                        Use @{emailCheck.hint.replace('Did you mean @', '').replace('?', '')}
                      </button>
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl border border-[#1E1C67]/20 bg-[#F8F9FC] text-sm text-[#1E1C67] flex items-start gap-2.5 leading-relaxed"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#1E1C67]" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isEmailSyntaxValid || isSubmitting}
                  className={`w-full min-h-[48px] px-5 py-3 rounded-xl font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-all ${
                    isEmailSyntaxValid && !isSubmitting
                      ? 'bg-[#1E1C67] text-white hover:bg-[#14124A] shadow-sm cursor-pointer'
                      : 'bg-[#9796BA] text-white/95 cursor-not-allowed'
                  }`}
                >
                  <span>{isSubmitting ? 'Checking directory...' : 'Send OTP Code'}</span>
                  <ArrowRight className="w-4 h-4 text-[#EFC61D]" />
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleVerifyOtp}
                className="space-y-5 animate-[fadeIn_180ms_ease-out]"
                noValidate
              >
                <div className="space-y-2">
                  <p className="text-sm text-brand-muted leading-relaxed">
                    Enter the 6-digit one-time code sent to{' '}
                    <span className="font-bold text-[#1E1C67] break-all">
                      {verifiedEmail}
                    </span>
                    .
                  </p>

                  {detectedRole && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border border-[#1E1C67]/15 bg-[#F8F9FC] text-[#1E1C67]">
                      {detectedRole === 'trainer' ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1E1C67]" />
                      ) : (
                        <GraduationCap className="w-3.5 h-3.5 text-[#1E1C67]" />
                      )}
                      <span>
                        Detected Portal:{' '}
                        {detectedRole === 'trainer'
                          ? 'Trainer Workspace'
                          : 'Trainee Learning Portal'}
                      </span>
                    </div>
                  )}
                </div>

                {/* 6 Individual Numeric OTP Inputs */}
                <div>
                  <label className="block text-[11px] font-bold tracking-wider uppercase text-[#1E1C67]/75 mb-2.5">
                    6-DIGIT VERIFICATION CODE
                  </label>
                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputsRef.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label={`OTP digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        className={`h-13 sm:h-14 w-full text-center text-xl font-bold rounded-xl border transition-all focus:outline-none ${
                          digit
                            ? 'border-[#1E1C67] bg-[#F8F9FC] text-[#1E1C67] ring-2 ring-[#EFC61D]/45'
                            : 'border-[#1E1C67]/20 bg-white text-[#1E1C67] focus:border-[#1E1C67] focus:ring-2 focus:ring-[#1E1C67]/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {infoMsg && (
                  <div className="p-3 rounded-xl border border-[#EFC61D]/60 bg-[#EFC61D]/15 text-xs font-semibold text-[#1E1C67] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#1E1C67]" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl border border-[#1E1C67]/20 bg-[#F8F9FC] text-sm text-[#1E1C67] flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#1E1C67]" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isOtpComplete || isSubmitting}
                  className={`w-full min-h-[48px] px-5 py-3 rounded-xl font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-all ${
                    isOtpComplete && !isSubmitting
                      ? 'bg-[#1E1C67] text-white hover:bg-[#14124A] shadow-sm cursor-pointer'
                      : 'bg-[#9796BA] text-white/95 cursor-not-allowed'
                  }`}
                >
                  <span>{isSubmitting ? 'Verifying code...' : 'Verify & Sign In'}</span>
                  <ArrowRight className="w-4 h-4 text-[#EFC61D]" />
                </button>

                <div className="flex items-center justify-between pt-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    className="inline-flex items-center gap-1.5 text-[#1E1C67] hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change email</span>
                  </button>

                  <button
                    type="button"
                    disabled={resendSeconds > 0 || isSubmitting}
                    onClick={handleResend}
                    className={`inline-flex items-center gap-1.5 ${
                      resendSeconds > 0
                        ? 'text-brand-muted cursor-not-allowed'
                        : 'text-[#1E1C67] hover:underline'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {resendSeconds > 0
                        ? `Resend code (${resendSeconds}s)`
                        : 'Resend code'}
                    </span>
                  </button>
                </div>

                {DEMO_ACCEPT_ANY_6_DIGIT_OTP && (
                  <p className="pt-3 border-t border-brand-border text-[11px] leading-relaxed text-brand-muted text-center">
                    Demo mode active — email delivery is simulated; enter any 6-digit numeric
                    code to continue.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
