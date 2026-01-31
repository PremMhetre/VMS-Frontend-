import React, { useState } from "react";
import axios from "axios";
import {
  Box,
  Button,
  Container,
  Stepper,
  Step,
  StepLabel,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Paper,
  InputAdornment,
} from "@mui/material";
import MailOutline from "@mui/icons-material/MailOutline";
import LockOutlined from "@mui/icons-material/LockOutlined";
import VpnKeyOutlined from "@mui/icons-material/VpnKeyOutlined";

const API_URL = import.meta.env.VITE_BACKEND_API_URL || "http://localhost:3000";

const steps = ["Enter Email", "Verify OTP", "Reset Password"];

const PasswordReset = () => {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleRequestOtp = async () => {
    if (!email) return setAlert({ type: "error", message: "Email is required" });

    setLoading(true);
    setAlert(null);

    try {
      await axios.post(`${API_URL}/request-password-reset`, { email });
      setStep(1);
      setAlert({ type: "success", message: "OTP sent to your email" });
    } catch (err) {
      setAlert({
        type: "error",
        message: err.response?.data?.message || "Failed to send OTP",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) return setAlert({ type: "error", message: "OTP is required" });

    setLoading(true);
    setAlert(null);

    try {
      await axios.post(`${API_URL}/verify-otp`, { email, otp });
      setStep(2);
      setAlert({ type: "success", message: "OTP verified" });
    } catch (err) {
      setAlert({
        type: "error",
        message: err.response?.data?.message || "Invalid OTP",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      return setAlert({ type: "error", message: "All fields are required" });
    }

    if (newPassword !== confirmPassword) {
      return setAlert({ type: "error", message: "Passwords do not match" });
    }

    setLoading(true);
    setAlert(null);

    try {
      await axios.post(`${API_URL}/reset-password`, {
        email,
        newPassword,
      });

      setAlert({ type: "success", message: "Password reset successful" });
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    } catch (err) {
      setAlert({
        type: "error",
        message: err.response?.data?.message || "Password reset failed",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container 
      maxWidth="md"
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
          maxWidth: 550,
        }}
      >
        <Box textAlign="center" mb={4}>
          <LockOutlined 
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
            Reset Password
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

        <Stepper 
          activeStep={step} 
          alternativeLabel 
          sx={{ 
            mb: 4,
            "& .MuiStepLabel-root .Mui-completed": {
              color: "#0d9488",
            },
            "& .MuiStepLabel-root .Mui-active": {
              color: "#0d9488",
            },
            "& .MuiStepIcon-root.Mui-completed": {
              color: "#0d9488",
            },
            "& .MuiStepIcon-root.Mui-active": {
              color: "#0d9488",
            },
          }}
        >
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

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

        {/* STEP 1 */}
        {step === 0 && (
          <Box>
            <TextField
              label="Email"
              fullWidth
              margin="normal"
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
              variant="contained"
              onClick={handleRequestOtp}
              disabled={loading}
              sx={{
                mt: 2,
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
            >
              {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Send OTP"}
            </Button>
          </Box>
        )}

        {/* STEP 2 */}
        {step === 1 && (
          <Box>
            <TextField
              label="OTP"
              fullWidth
              margin="normal"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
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
                    <VpnKeyOutlined sx={{ color: "#0d9488" }} />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              fullWidth
              variant="contained"
              onClick={handleVerifyOtp}
              disabled={loading}
              sx={{
                mt: 2,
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
            >
              {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Verify OTP"}
            </Button>
          </Box>
        )}

        {/* STEP 3 */}
        {step === 2 && (
          <Box>
            <TextField
              label="New Password"
              type="password"
              fullWidth
              margin="normal"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
            <TextField
              label="Confirm Password"
              type="password"
              fullWidth
              margin="normal"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
              variant="contained"
              onClick={handleResetPassword}
              disabled={loading}
              sx={{
                mt: 2,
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
            >
              {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Reset Password"}
            </Button>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default PasswordReset;