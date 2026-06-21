import { Link } from 'react-router-dom';

/** Floating chat launcher shown on every page. */
export default function ChatBubble() {
  return (
    <Link to="/enquiry" className="fixed right-5 bottom-5 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-brand to-teal text-white grid place-items-center text-2xl shadow-lg hover:scale-105 transition" aria-label="Chat with our assistant" title="Ask our assistant">
      💬
    </Link>
  );
}
