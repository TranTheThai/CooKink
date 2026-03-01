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
    <section className="flex min-h-[calc(100vh-100px)] w-full flex-col overflow-hidden rounded-[22px] border border-line bg-surface shadow-app lg:h-[calc(100vh-100px)]">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-[linear-gradient(135deg,rgba(47,111,246,0.12),rgba(123,97,255,0.08))] p-5">
        <div>
          <h2>Trợ lý nấu ăn CooKink</h2>
          <p className="text-muted">
            Nhập câu hỏi ngắn gọn để nhận gợi ý món nhanh và dễ nấu.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8daf6] bg-[#eaf2ff] px-3 py-2 text-[13px] font-bold text-[#3359aa]">
          <Sparkles size={16} />
          Sẵn sàng hỗ trợ
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.75fr)]">
        <div className="grid min-h-0 grid-rows-[1fr_auto_auto] gap-3 p-4">
          <div
            className="grid min-h-0 gap-4 overflow-y-auto rounded-[16px] border border-line bg-soft p-4"
            ref={threadRef}
          >
            <div className="justify-self-center rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-bold text-muted">
              Hôm nay
            </div>
            {messages.map((msg, idx) => {
              const isUser = msg.from === 'user';
              return (
                <div
                  key={`${msg.from}-${idx}`}
                  className={`grid items-start gap-3 ${isUser ? 'grid-cols-[minmax(0,1fr)_30px]' : 'grid-cols-[30px_minmax(0,1fr)]'}`}
                >
                  <div
                    className={`flex h-[30px] w-[30px] items-center justify-center rounded-full text-[14px] ${
                      isUser
                        ? 'order-2 bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] text-white'
                        : 'border border-line bg-surface text-muted'
                    }`}
                  >
                    {isUser ? <UserRound size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={`grid gap-1.5 ${isUser ? 'order-1 justify-self-end text-right' : ''}`}>
                    <div className="text-[12px] font-bold text-muted">
                      {isUser ? 'Bạn' : 'AI CooKink'} · {msg.time}
                    </div>
                    <div
                      className={`max-w-[620px] rounded-[16px] px-3 py-2 text-[15px] leading-[1.6] ${
                        isUser
                          ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] text-white shadow-[0_10px_18px_rgba(47,111,246,0.24)]'
                          : 'border border-line bg-surface text-ink shadow-[0_8px_18px_rgba(31,49,90,0.08)]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-2">
            <form
              className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center"
              onSubmit={(event) => {
                event.preventDefault();
                handleSend();
              }}
            >
              <input
                placeholder="Ví dụ: Mình có trứng, cà chua, hành tây. Gợi ý món tối trong 25 phút."
                value={input}
                onChange={(event) => setInput(event.target.value)}
                className="h-[46px] w-full rounded-[12px] border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(47,111,246,0.2)]"
              />
              <button className="inline-flex h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-5 text-[15px] font-semibold text-white shadow-app transition hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]" type="submit">
                <Send size={16} />
                Gửi
              </button>
            </form>
            <div className="inline-flex items-center gap-2 text-[13px] text-muted">
              <Clock3 size={14} />
              Phản hồi trung bình: 2 - 4 giây
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-line pt-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-[14px] font-semibold text-ink transition hover:bg-soft"
                type="button"
                onClick={() => setInput(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <aside className="grid gap-3 border-t border-line bg-soft p-4 lg:border-l lg:border-t-0">
          <div className="rounded-[14px] border border-line bg-surface p-4">
            <h3 className="mb-3 flex items-center gap-2 text-[18px]">
              <Wand2 size={18} />
              Gợi ý ngữ cảnh
            </h3>
            <div className="grid gap-2">
              {suggestionCards.map((card) => (
                <button
                  key={card.title}
                  className="rounded-[11px] border border-line bg-surface p-3 text-left transition hover:bg-soft"
                  type="button"
                >
                  <div className="text-[14px] font-bold text-ink">{card.title}</div>
                  <div className="text-[13px] text-muted">{card.meta}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[14px] border border-line bg-surface p-4">
            <h3 className="mb-3 flex items-center gap-2 text-[18px]">
              <BookOpen size={18} />
              Mẹo để kết quả chuẩn
            </h3>
            <ul className="list-disc pl-4 text-[14px] leading-[1.65] text-muted">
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
