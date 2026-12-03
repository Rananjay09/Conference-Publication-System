import { BrowserRouter } from 'react-router-dom';
import { DemoRoleProvider } from './context/DemoRoleContext';
import AppRoutes from './routes/AppRoutes';
import ToastBanner from './components/common/ToastBanner';

export default function App() {
  return (
    <DemoRoleProvider>
      <BrowserRouter>
        <AppRoutes />
        <ToastBanner />
      </BrowserRouter>
    </DemoRoleProvider>
  );
}
