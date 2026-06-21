import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ChatBubble from './components/chat/ChatBubble';
import Home from './components/Home';
import About from './components/About';
import Contact from './components/Contact';
import ServiceList from './components/services/ServiceList';
import ServiceDetail from './components/services/ServiceDetail';
import Checkout from './components/payments/Checkout';
import PaymentSuccess from './components/payments/PaymentSuccess';
import OrderTracking from './components/orders/OrderTracking';
import VerifyCertificate from './components/orders/VerifyCertificate';
import LiveChat from './components/chat/LiveChat';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/services" element={<ServiceList />} />
<Route path="/services/:idOrSlug" element={<ServiceDetail />} />
<Route path="/track/:orderNumber" element={<OrderTracking />} />
<Route path="/track" element={<OrderTracking />} />
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<ServiceList />} />
          <Route path="/services/:idOrSlug" element={<ServiceDetail />} />
          <Route path="/prices" element={<ServiceList compact />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/enquiry" element={<LiveChat />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment-success/:orderNumber" element={<PaymentSuccess />} />
          <Route path="/track/:orderNumber" element={<OrderTracking />} />
          <Route path="/track" element={<OrderTracking />} />
          <Route path="/verify/:code" element={<VerifyCertificate />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <ChatBubble />
    </div>
  );
}