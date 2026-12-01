
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { Heart, Sparkles, Eye, EyeOff } from "lucide-react";

export default function Auth({
  isPasswordRecovery = false,
  onRecoveryComplete
}) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoverySaved, setRecoverySaved] = useState(false);

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode("recovery");
      setMessage("");
    }
  }, [isPasswordRecovery]);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      if (mode === "forgot") {
        if (!email.trim()) {
          throw new Error("Please enter your email address 💗");
        }

        const { error } =
          await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin
          });

        if (error) throw error;

        setMessage(
          "If an account exists with this email, a password reset link has been sent. Please check your inbox! 💌"
        );
      }

      else if (mode === "recovery") {
        if (password.length < 6) {
          throw new Error("Password must have at least 6 characters.");
        }

        if (password !== confirmPassword) {
          throw new Error("Your passwords do not match. 💗");
        }

        const { error } = await supabase.auth.updateUser({
          password
        });

        if (error) throw error;

        setRecoverySaved(true);
        setPassword("");
        setConfirmPassword("");
        setMessage("Your new password has been saved successfully! 🎉");
      }

      else if (mode === "login") {
        if (!email.trim() || !password) {
          throw new Error("Please enter your email and password 💗");
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
      }

      else {
        if (!email.trim() || !password) {
          throw new Error("Please enter your email and password 💗");
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password
        });

        if (error) throw error;

        if (data.session) {
          setMessage("Your account is ready! Welcome, lovely! 💕");
        } else {
          setMessage(
            "Account created! Please check your email and confirm your address before logging in. 💌"
          );
        }
      }
    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isRecovery = mode === "recovery";
  const isForgot = mode === "forgot";

  const title = isRecovery
    ? "Create a new password 💗"
    : isForgot
    ? "Forgot your password?"
    : mode === "login"
    ? "Welcome back, gorgeous!"
    : "Create your glow account";

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: "24px",
      background: "linear-gradient(135deg, #fff0f6, #fce4ec, #f3e5f5)",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "420px",
        padding: "38px",
        borderRadius: "25px",
        background: "white",
        boxShadow: "0 15px 45px rgba(190, 100, 140, 0.15)",
        textAlign: "center",
        boxSizing: "border-box"
      }}>
        <div style={{ color: "#e879a5", marginBottom: "12px" }}>
          <Heart size={42} fill="#f9c5d8" />
        </div>

        <h1 style={{ color: "#b94d7b", margin: "0 0 8px" }}>
          GirlsGlowDiary
        </h1>

        <p style={{ color: "#9b7183", marginBottom: "28px" }}>
          Your little happy place ♡
        </p>

        <div style={{ color: "#d66b99", marginBottom: "12px" }}>
          <Sparkles size={22} />
        </div>

        <h2 style={{ color: "#75445a" }}>{title}</h2>

        <p style={{ color: "#9b8290", fontSize: "14px" }}>
          {isRecovery
            ? "Your fresh start begins here 🌷"
            : isForgot
            ? "Enter your registered email and we'll send you a reset link. 💌"
            : mode === "login"
            ? "Log in to your little world 💗"
            : "Your own private space starts here 🌷"}
        </p>

        <form onSubmit={handleSubmit}>
          {!isRecovery && (
            <input
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              required
              style={inputStyle}
            />
          )}

          {!isForgot && (
            <>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    isRecovery
                      ? "New password (at least 6 characters)"
                      : "Password (at least 6 characters)"
                  }
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete={isRecovery ? "new-password" : mode === "login" ? "current-password" : "new-password"}
                  minLength={6}
                  required
                  style={{ ...inputStyle, paddingRight: "48px" }}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={eyeStyle}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              {isRecovery && (
                <input
                  type="password"
                  placeholder="Confirm your new password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  style={inputStyle}
                />
              )}
            </>
          )}

          {mode === "login" && (
            <div style={{ textAlign: "right", marginTop: "12px" }}>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setMessage("");
                }}
                style={linkStyle}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {!recoverySaved && (
            <button type="submit" disabled={loading} style={primaryStyle}>
              {loading
                ? "Please wait..."
                : isRecovery
                ? "Save New Password 💗"
                : isForgot
                ? "Send Reset Link 💌"
                : mode === "login"
                ? "Log in 💗"
                : "Create my account ✨"}
            </button>
          )}
        </form>

        {message && (
          <p style={{
            color: message.toLowerCase().includes("error") ||
              message.toLowerCase().includes("don't match") ||
              message.toLowerCase().includes("must have")
              ? "#c03962"
              : "#a34c76",
            fontSize: "13px",
            lineHeight: 1.6,
            overflowWrap: "anywhere"
          }}>
            {message}
          </p>
        )}

        {recoverySaved && (
          <button
            type="button"
            onClick={onRecoveryComplete}
            style={primaryStyle}
          >
            Continue to my diary 🌷
          </button>
        )}

        {!isRecovery && (
          <p style={{
            color: "#98798a",
            fontSize: "14px",
            marginTop: "24px"
          }}>
            {isForgot
              ? "Remember your password? "
              : mode === "login"
              ? "New here? "
              : "Already have an account? "}

            <button
              type="button"
              onClick={() => {
                setMode(isForgot ? "login" : mode === "login" ? "signup" : "login");
                setMessage("");
              }}
              style={linkStyle}
            >
              {isForgot || mode === "signup" ? "Log in" : "Sign up"}
            </button>
          </p>
        )}

        {isRecovery && !recoverySaved && (
          <p style={{ color: "#98798a", fontSize: "13px" }}>
            Enter a new password for your account.
          </p>
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  boxSizing: "border-box",
  width: "100%",
  padding: "14px",
  marginTop: "14px",
  border: "1px solid #f0c8d9",
  borderRadius: "12px",
  outlineColor: "#e879a5",
  fontSize: "14px"
};

const eyeStyle = {
  position: "absolute",
  right: "12px",
  top: "27px",
  border: "none",
  background: "transparent",
  color: "#b76b8b",
  cursor: "pointer"
};

const linkStyle = {
  border: "none",
  background: "none",
  color: "#d45f91",
  fontWeight: "bold",
  cursor: "pointer"
};

const primaryStyle = {
  width: "100%",
  padding: "15px",
  marginTop: "20px",
  border: "none",
  borderRadius: "12px",
  background: "linear-gradient(90deg, #e879a5, #c77dba)",
  color: "white",
  fontWeight: "bold",
  fontSize: "15px",
  cursor: "pointer"
};
