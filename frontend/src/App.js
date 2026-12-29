import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SessionProvider, useSession } from './session';
import CrashScreen from './ui/CrashScreen';
import { NoticeProvider } from './ui/Notice';
import Shell from './ui/Shell';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Today from './pages/Today';
import Catalogue from './pages/Catalogue';
import BookSheet from './pages/BookSheet';
import Loans from './pages/Loans';
import Management from './pages/Management';

function Pages() {
  const { user, isStaff } = useSession();
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<SignIn />} />
        <Route path="/register" element={<SignUp />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Today />} />
        <Route path="/books" element={<Catalogue />} />
        <Route path="/books/:id" element={<BookSheet />} />
        <Route path="/my-loans" element={<Loans />} />
        {isStaff && <Route path="/dashboard" element={<Management />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <CrashScreen>
      <BrowserRouter>
        <SessionProvider>
          <NoticeProvider><Pages /></NoticeProvider>
        </SessionProvider>
      </BrowserRouter>
    </CrashScreen>
  );
}
