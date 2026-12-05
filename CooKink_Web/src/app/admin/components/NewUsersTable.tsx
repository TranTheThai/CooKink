import React from 'react';

type NewUser = {
  name: string;
  email: string;
  joinedAt: string;
  role: string;
  status: string;
};

type NewUsersTableProps = {
  users: NewUser[];
  loading?: boolean;
};

const NewUsersTable: React.FC<NewUsersTableProps> = ({ users, loading = false }) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="m-0 text-lg font-bold text-slate-900">Người dùng mới</h2>
          <p className="m-0 mt-1 text-sm font-medium text-slate-500">
            Danh sách tài khoản vừa tham gia CooKink.
          </p>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              {['Người dùng', 'Email', 'Ngày tham gia', 'Vai trò', 'Trạng thái'].map((column) => (
                <th
                  key={column}
                  className="px-4 py-3 text-xs font-bold uppercase tracking-[0.04em] text-slate-500"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [0, 1, 2, 3].map((item) => (
                <tr key={item} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-4">
                    <span className="block h-10 w-40 animate-pulse rounded-xl bg-slate-100" />
                  </td>
                  <td className="px-4 py-4">
                    <span className="block h-4 w-48 animate-pulse rounded bg-slate-100" />
                  </td>
                  <td className="px-4 py-4">
                    <span className="block h-4 w-24 animate-pulse rounded bg-slate-100" />
                  </td>
                  <td className="px-4 py-4">
                    <span className="block h-4 w-20 animate-pulse rounded bg-slate-100" />
                  </td>
                  <td className="px-4 py-4">
                    <span className="block h-6 w-24 animate-pulse rounded-full bg-slate-100" />
                  </td>
                </tr>
              ))
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm font-semibold text-slate-500">
                  Chưa có người dùng mới.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.email} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-50 text-sm font-bold text-violet-700">
                        {user.name
                          .split(' ')
                          .map((segment) => segment[0])
                          .slice(-2)
                          .join('')}
                      </div>
                      <span className="font-bold text-slate-900">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm font-medium text-slate-500">{user.email}</td>
                  <td className="px-4 py-4 text-sm font-medium text-slate-600">{user.joinedAt}</td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-700">{user.role}</td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        user.status === 'Hoạt động'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default NewUsersTable;
