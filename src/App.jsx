import React from 'react';
import { useStore } from './store';
import Login from './components/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Procurement from './pages/Procurement';
import Inventory from './pages/Inventory';
import Accounting from './pages/Accounting';
import Projects from './pages/Projects';
import Team from './pages/Team';
import CRM from './pages/CRM';
import HRM from './pages/HRM';
import Approvals from './pages/Approvals';
import AdminPanel from './pages/AdminPanel';
import EmployeeApp from './components/EmployeeApp';
import QuoteFormPage from './components/QuoteFormPage';

export default function App() {
  const { isLoggedIn, activePage } = useStore();

  // Standalone Google-Form-style Quotation Preview / Supplier Link in new tab
  const params = new URLSearchParams(window.location.search);
  const quoteParam = params.get('quotePreview');
  if (quoteParam) {
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(quoteParam))));
      return <QuoteFormPage payload={decoded} />;
    } catch {
      return <QuoteFormPage payload={{ title: 'Quotation Form Preview' }} />;
    }
  }

  if (!isLoggedIn) {
    return <Login />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'procurement':
        return <Procurement />;
      case 'inventory':
        return <Inventory />;
      case 'accounting':
        return <Accounting />;
      case 'projects':
        return <Projects />;
      case 'team':
        return <Team />;
      case 'crm':
        return <CRM />;
      case 'hrm':
        return <HRM />;
      case 'approvals':
        return <Approvals />;
      case 'admin':
      case 'approval-design':
        return <AdminPanel />;
      case 'employee-app':
        return <EmployeeApp />;
      default:
        return <Dashboard />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
}
