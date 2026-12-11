import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import App from './App';
import './index.css';

const tema = createTheme({
  palette: {
    primary: { main: '#285bc0', dark: '#193f85' },
    text: { primary: '#1b2f4d', secondary: '#728099' },
    background: { default: '#f5f7fb', paper: '#ffffff' }
  },
  typography: {
    fontFamily: 'Arial, Helvetica, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 }
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 8 } } },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: '#e0e6f0' }, root: { backgroundColor: '#fff', fontSize: 14 } } },
    MuiPaper: { defaultProps: { elevation: 0 } }
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={tema}>
      <CssBaseline />
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
