import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { PersonalStoragePage } from './pages/PersonalStoragePage';
import { SharedPackagePage } from './pages/SharedPackagePage';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/storage" element={<PersonalStoragePage />} />
                <Route path="/shared/:token" element={<SharedPackagePage />} />
            </Routes>
        </BrowserRouter>
    );
}