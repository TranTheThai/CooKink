import React from 'react';

const menu = [
  'Bếp cá nhân',
  'Các bạn bếp',
  'Món vừa xem',
  'Cài đặt',
  'Câu hỏi thường gặp',
  'Gửi góp ý',
];

export default function ProfilePage() {
  return (
    <div className="panel">
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <div className="avatar" style={{ width: 64, height: 64 }} />
        <div>
          <h3>Trần Thế Thái</h3>
          <div className="muted">@cook_115353451</div>
        </div>
      </div>
      <div style={{ marginTop: 18 }}>
        {menu.map((item) => (
          <div key={item} style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
