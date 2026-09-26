'use client';

import { useState, useEffect } from 'react';
import { Users, UserPlus, CheckCircle2, X } from 'lucide-react';
import { superAdminApi } from '@/services/api/superadmin-api';

export default function InternalTeamManagementPage() {
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Form State for Adding New Internal Member
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('InternalDigitaLink2026!');
  const [role, setRole] = useState('SUPERADMIN');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchInternalTeam = async () => {
    setIsLoading(true);
    try {
      const data = await superAdminApi.getInternalTeam();
      setTeamMembers(data);
    } catch (err) {
      console.error('Failed to fetch internal team members:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInternalTeam();
  }, []);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await superAdminApi.addInternalTeamMember({
        name,
        email,
        phoneNumber,
        password,
        role,
      });

      setSuccessMessage('Anggota tim internal baru berhasil ditambahkan.');
      setIsModalOpen(false);
      setName('');
      setEmail('');
      setPhoneNumber('');
      fetchInternalTeam();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error('Failed to add internal team member:', err);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-rose-500" />
            Manajemen Tim Internal PT DigitaLink
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kelola personel internal SuperAdmin dan tim teknis. Halaman publik register internal ditutup (Only Seed & Admin Managed).
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs transition-all shadow-md flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" /> Tambah Tim Internal Baru
        </button>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {successMessage}
        </div>
      )}

      {/* Internal Team Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">Nama Tim</th>
                <th className="p-4">Email Operasional</th>
                <th className="p-4">No. WhatsApp</th>
                <th className="p-4">Peran Internal</th>
                <th className="p-4">Tanggal Bergabung</th>
                <th className="p-4">Status Sesi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {teamMembers.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-600 text-white font-bold flex items-center justify-center text-xs">
                      {member.name.charAt(0)}
                    </div>
                    <span>{member.name}</span>
                  </td>
                  <td className="p-4 font-mono text-slate-600 dark:text-slate-400">{member.email}</td>
                  <td className="p-4 font-mono text-slate-600 dark:text-slate-400">{member.phoneNumber || '-'}</td>
                  <td className="p-4">
                    <span className="bg-rose-500/10 text-rose-500 border border-rose-500/20 px-2.5 py-1 rounded-full text-[10px] font-bold font-mono">
                      {member.role}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400 font-mono">{member.createdAt}</td>
                  <td className="p-4 text-emerald-500 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> ACTIVE VAULT
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Internal Member Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm flex items-center gap-2 text-rose-400">
                <UserPlus className="w-4 h-4" /> Tambah Tim Internal PT DigitaLink
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Nama Lengkap Tim</label>
                <input
                  type="text"
                  required
                  placeholder="Hilal Technical Lead"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Email @digitalink.id</label>
                <input
                  type="email"
                  required
                  placeholder="hilal@digitalink.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">No. WhatsApp</label>
                <input
                  type="text"
                  placeholder="081234567890"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Password Akses Console Initial</label>
                <input
                  type="text"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-xs font-bold text-white hover:from-rose-500 hover:to-amber-500"
                >
                  Simpan Tim Internal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
