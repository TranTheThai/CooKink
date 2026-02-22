import { useEffect, useRef, useState } from 'react';
import { Bot, UserRound, Send, Sparkles, Clock3, Wand2, BookOpen } from 'lucide-react';

const initialMessages = [
  {
    from: 'ai',
    time: '09:20',
    text: 'Chào bạn, hãy nhập nguyên liệu và thời gian nấu, mình sẽ gợi ý món phù hợp.',
  },
  {
    from: 'user',
    time: '09:21',
    text: 'Mình có ức gà, nấm, cà rốt. Cần món ít dầu trong 30 phút.',
  },
  {
    from: 'ai',
    time: '09:21',
    text: 'Gợi ý nhanh: 1) Gà xào nấm cà rốt 2) Soup gà nấm 3) Gà áp chảo sốt nấm.',
  },
];

const quickPrompts = [
  'Món tối dưới 20 phút',
  'Món healthy nhiều đạm',
  'Món tận dụng đồ còn trong tủ lạnh',
  'Món cho 2 người, ít dầu',
];

const suggestionCards = [
  {
    title: 'Combo bữa tối nhanh',
    meta: '3 món · dưới 30 phút',
  },
  {
    title: 'Món cho người tập gym',
    meta: 'Nhiều đạm · ít tinh bột',
  },
  {
    title: 'Món tiết kiệm theo tuần',
    meta: 'Tận dụng nguyên liệu',
  },
];

const tips = [
  'Nêu rõ nguyên liệu chính và số người ăn.',
  'Thêm giới hạn thời gian nấu.',
  'Chọn khẩu vị: ít cay, ít dầu, healthy.',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const threadRef = useRef<HTMLDivElement>(null);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    const time = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setMessages((prev) => [...prev, { from: 'user', time, text }]);
    setInput('');
  };

  useEffect(() => {
    if (!threadRef.current) return;
    threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [messages]);

  return (
    <section className="assistant-studio panel">
      <header className="assistant-studio-head">
        <div>
          <h2>Trợ lý nấu ăn CooKink</h2>
          <p className="muted">Nhập câu hỏi ngắn gọn để nhận gợi ý món nhanh và dễ nấu.</p>
        </div>
        <div className="assistant-studio-status">
          <Sparkles size={16} />
          Sẵn sàng hỗ trợ
        </div>
      </header>

      <div className="assistant-studio-body">
        <div className="assistant-studio-main">
          <div className="assistant-studio-thread" ref={threadRef}>
            <div className="assistant-studio-day">Hôm nay</div>
            {messages.map((msg, idx) => (
              <div key={`${msg.from}-${idx}`} className={`assistant-studio-row ${msg.from}`}>
                <div className="assistant-studio-avatar">{msg.from === 'ai' ? <Bot size={16} /> : <UserRound size={16} />}</div>
                <div className="assistant-studio-content">
                  <div className="assistant-studio-meta">{msg.from === 'ai' ? 'AI CooKink' : 'Bạn'} · {msg.time}</div>
                  <div className="assistant-studio-bubble">{msg.text}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="assistant-studio-composer">
            <form
              className="assistant-studio-composer-row"
              onSubmit={(event) => {
                event.preventDefault();
                handleSend();
              }}
            >
              <input
                placeholder="Ví dụ: Mình có trứng, cà chua, hành tây. Gợi ý món tối trong 25 phút."
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
              <button className="btn assistant-studio-send" type="submit">
                <Send size={16} />
                Gửi
              </button>
            </form>
            <div className="assistant-studio-latency">
              <Clock3 size={14} />
              Phản hồi trung bình: 2 - 4 giây
            </div>
          </div>

          <div className="assistant-studio-prompts">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                className="assistant-studio-chip"
                type="button"
                onClick={() => setInput(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <aside className="assistant-studio-side">
          <div className="assistant-studio-card">
            <h3>
              <Wand2 size={18} />
              Gợi ý ngữ cảnh
            </h3>
            <div className="assistant-studio-card-list">
              {suggestionCards.map((card) => (
                <button key={card.title} className="assistant-studio-card-item" type="button">
                  <div className="assistant-studio-card-title">{card.title}</div>
                  <div className="assistant-studio-card-meta">{card.meta}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="assistant-studio-card">
            <h3>
              <BookOpen size={18} />
              Mẹo để kết quả chuẩn
            </h3>
            <ul className="assistant-studio-tip-list">
              {tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
