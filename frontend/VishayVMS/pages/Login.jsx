import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Paper,
  InputAdornment,
} from "@mui/material";

import MailOutline from "@mui/icons-material/MailOutline";
import LockOutlined from "@mui/icons-material/LockOutlined";
import VpnKeyOutlined from "@mui/icons-material/VpnKeyOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState("email"); // email | password
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [showForgot, setShowForgot] = useState(false);

  const navigate = useNavigate();

  // 🔹 STEP 1: CHECK USER
  const handleCheckUser = async () => {
    if (!email) {
      return setAlert({ type: "error", message: "Email is required!" });
    }

    setLoading(true);
    setAlert(null);

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_API_URL}/checkUser`,
        { email }
      );

      if (res.data.status === "approved") {
        setStep("password");
        setAlert({ type: "success", message: "User found. Enter password." });
      } else {
        setAlert({ type: "error", message: res.data.message });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err.response?.data?.message || "Server error",
      });
    } finally {
      setLoading(false);
    }
  };

  // 🔹 STEP 2: VERIFY PASSWORD
  const handleVerifyPassword = async () => {
    if (!password) {
      return setAlert({ type: "error", message: "Password is required!" });
    }

    setLoading(true);
    setAlert(null);
    setShowForgot(false);

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_API_URL}/verifyPassword`,
        { email, password }
      );

      const { token, user } = res.data;

      localStorage.setItem("authToken", token);
      localStorage.setItem("user", JSON.stringify(user));

      setAlert({ type: "success", message: "Login successful!" });

      // 🔥 ROLE → ROUTE
      const roleRouteMap = {
        process_admin: "/pad",
        he: "/hed",
        sm: "/smd",
        sg: "/sgd",
      };

      navigate(roleRouteMap[user.role] || "/");
    } catch (err) {
      const message = err.response?.data?.message || "Login failed";

      setAlert({ type: "error", message });

      // 👇 Show forgot password only for wrong password
      if (message.toLowerCase().includes("password")) {
        setShowForgot(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container
      maxWidth="sm"
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)",
      }}
    >
      <Paper 
        elevation={10} 
        sx={{ 
          p: 5, 
          borderRadius: 3, 
          width: "100%",
          maxWidth: 450,
        }}
      >
        <Box textAlign="center" mb={4}>
          <VpnKeyOutlined 
            sx={{ 
              fontSize: 56, 
              color: "#0d9488",
              mb: 2,
            }} 
          />
          <Typography 
            variant="h4" 
            fontWeight="bold"
            sx={{ 
              color: "#0f172a",
              mb: 1,
            }}
          >
            Welcome to VMS
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ 
              color: "#64748b",
            }}
          >
            Visitor Management System
          </Typography>
        </Box>

        {alert && (
          <Alert 
            severity={alert.type} 
            sx={{ 
              mb: 3,
              borderRadius: 2,
            }}
          >
            {alert.message}
          </Alert>
        )}

        {step === "email" ? (
          <>
            <TextField
              fullWidth
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  "&.Mui-focused fieldset": {
                    borderColor: "#0d9488",
                  },
                },
                "& .MuiInputLabel-root.Mui-focused": {
                  color: "#0d9488",
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <MailOutline sx={{ color: "#0d9488" }} />
                  </InputAdornment>
                ),
              }}
            />

            <Button
              fullWidth
              sx={{ 
                mt: 3,
                py: 1.5,
                borderRadius: 2,
                backgroundColor: "#0d9488",
                fontSize: "1rem",
                fontWeight: 600,
                textTransform: "none",
                "&:hover": {
                  backgroundColor: "#0f766e",
                },
              }}
              variant="contained"
              onClick={handleCheckUser}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Continue"}
            </Button>
          </>
        ) : (
          <>
            <Box
              sx={{
                mb: 3,
                p: 2,
                background: "#d1fae5",
                borderRadius: 2,
                display: "flex",
                gap: 1.5,
                alignItems: "center",
                border: "1px solid #10b981",
              }}
            >
              <CheckCircleOutline sx={{ color: "#059669" }} />
              <Typography sx={{ color: "#065f46", fontWeight: 500 }}>
                {email}
              </Typography>
            </Box>

            <TextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  "&.Mui-focused fieldset": {
                    borderColor: "#0d9488",
                  },
                },
                "& .MuiInputLabel-root.Mui-focused": {
                  color: "#0d9488",
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined sx={{ color: "#0d9488" }} />
                  </InputAdornment>
                ),
              }}
            />

            <Button
              fullWidth
              sx={{ 
                mt: 3,
                py: 1.5,
                borderRadius: 2,
                backgroundColor: "#0d9488",
                fontSize: "1rem",
                fontWeight: 600,
                textTransform: "none",
                "&:hover": {
                  backgroundColor: "#0f766e",
                },
              }}
              variant="contained"
              onClick={handleVerifyPassword}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Login"}
            </Button>

            {/* 👇 FORGOT PASSWORD (only when wrong password) */}
            {showForgot && (
              <Typography
                sx={{
                  mt: 2,
                  textAlign: "right",
                  color: "#0d9488",
                  cursor: "pointer",
                  fontWeight: 500,
                  "&:hover": {
                    textDecoration: "underline",
                  },
                }}
                onClick={() =>
                  navigate("/change/password", {
                    state: { email },
                  })
                }
              >
                Forgot password?
              </Typography>
            )}
          </>
        )}
      </Paper>
    </Container>
  );
};

export default Login;