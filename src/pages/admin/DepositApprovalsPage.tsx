import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { DepositTransaction } from '../../types';
import { formatRupiah, formatTanggalWaktu, formatStatusBadge } from '../../utils/formatters';
import { ProofModal } from '../../components/ui/ProofModal';
import { Modal } from '../../components/ui/Modal';
import {
  ArrowDownLeft,
  CheckCircle,
  XCircle,
  Eye,
  AlertCircle,
  Search,
  Check,
  X,
  CreditCard,
  Building,
  PlusCircle,
} from 'lucide-react';
import { AdminDepositModal } from '../../components/admin/AdminDepositModal';

export const DepositApprovalsPage: React.FC = () => {
  const { user } = useAuth();
  const [deposits, setDeposits] = useState<DepositTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('MENUNGGU_PERSETUJUAN');
  const [selectedProof, setSelectedProof] = useState<{ url: string; trx: string } | null>(null);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

  // Approval modal state
  const [actionItem, setActionItem] = useState<{ item: DepositTransaction; action: 'APPROVE' | 'REJECT' } | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchDeposits = async () => {
    setLoading(true);
    try {
      const data = await api.getDeposits();
      setDeposits(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  const handleProcess = async () => {
    if (!actionItem || !user) return;
    setProcessing(true);
    try {
      if (actionItem.action === 'APPROVE') {
        const res = await api.approveDeposit(actionItem.item.id, adminNote || 'Disetujui oleh admin bendahara', user.username);
        if (res.success) {
          setToast({ type: 'success', message: res.message });
          setActionItem(null);
          setAdminNote('');
          await fetchDeposits();
        } else {
          setToast({ type: 'error', message: res.message });
        }
      } else {
        const res = await api.rejectDeposit(actionItem.item.id, adminNote || 'Ditolak oleh admin', user.username);
        if (res.success) {
          setToast({ type: 'success', message: res.message });
          setActionItem(null);
          setAdminNote('');
          await fetchDeposits();
        } else {
          setToast({ type: 'error', message: res.message });
        }
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Gagal memproses setoran.' });
    } finally {
      setProcessing(false);
    }
  };

  const filtered = (deposits || []).filter((d) => {
    if (filterStatus === 'ALL') return true;
    return d.status === filterStatus;
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-3.5 rounded-xl flex items-center justify-between text-xs font-semibold shadow-card ${
            toast.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-200'
              : 'bg-rose-500/10 text-rose-600 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-500 hover:text-slate-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold tracking-wider uppercase mb-3">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>KAS MASUK ATLIT</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Persetujuan Setoran Tabungan</h1>
          <p className="text-sm text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
            Verifikasi transfer atau kas tunai atlet. Transaksi yang disetujui akan menambah saldo tepat satu kali.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsDepositModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Input Setoran Langsung</span>
          </button>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
          <button
            onClick={() => setFilterStatus('MENUNGGU_PERSETUJUAN')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
              filterStatus === 'MENUNGGU_PERSETUJUAN'
                ? 'bg-white text-amber-800 font-bold shadow-sm ring-1 ring-amber-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Menunggu ({deposits.filter((d) => d.status === 'MENUNGGU_PERSETUJUAN').length})
          </button>
          <button
            onClick={() => setFilterStatus('DISETUJUI')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
              filterStatus === 'DISETUJUI'
                ? 'bg-white text-emerald-700 font-bold shadow-sm ring-1 ring-emerald-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Disetujui
          </button>
          <button
            onClick={() => setFilterStatus('DITOLAK')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
              filterStatus === 'DITOLAK'
                ? 'bg-white text-rose-700 font-bold shadow-sm ring-1 ring-rose-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Ditolak
          </button>
          <button
            onClick={() => setFilterStatus('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
              filterStatus === 'ALL'
                ? 'bg-white text-slate-900 font-bold shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Semua
          </button>
        </div>
      </div>
    </div>

      {/* List / Cards */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 text-slate-500">
            <CheckCircle className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <p className="font-semibold text-sm">Tidak ada transaksi setoran pada status ini.</p>
          </div>
        ) : (
          filtered.map((item) => {
            const badge = formatStatusBadge(item.status);
            const isPending = item.status === 'MENUNGGU_PERSETUJUAN';

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-300 transition"
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 shrink-0 border border-emerald-500/20">
                    <ArrowDownLeft className="w-6 h-6" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-amber-600 font-bold">{item.nomorTransaksi}</span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${badge.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                        {badge.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] text-slate-700 font-mono">
                        {item.metodePembayaran}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900">
                      {item.namaLengkap}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({item.unitRanting} • {item.nomorInduk})
                      </span>
                    </h3>

                    <p className="text-xs text-slate-500">
                      Keperluan/Keterangan: <span className="text-slate-800">{item.keterangan || '-'}</span>
                    </p>

                    {item.metodePembayaran === 'TRANSFER' && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-2 font-mono">
                        <CreditCard className="w-3 h-3 text-slate-500" />
                        <span>
                          {item.namaBankPengirim || 'Bank'} Rek: {item.nomorRekeningPengirim || '-'}
                        </span>
                      </p>
                    )}

                    <p className="text-[10px] text-slate-500">
                      Diajukan: {formatTanggalWaktu(item.tanggalPengajuan)}
                      {item.disetujuiOleh && ` • Diproses oleh: ${item.disetujuiOleh}`}
                    </p>

                    {item.catatanAdmin && (
                      <div className="mt-2 p-2 rounded-lg bg-white border border-slate-200 text-xs text-amber-600">
                        <span className="font-semibold text-slate-500">Catatan Admin: </span>
                        {item.catatanAdmin}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side: Amount and Actions */}
                <div className="flex flex-col md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-200">
                  <div className="text-left md:text-right">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Nominal Setoran</p>
                    <p className="text-2xl font-black text-emerald-600">{formatRupiah(item.nominal)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.buktiTransferUrl && (
                      <button
                        onClick={() => setSelectedProof({ url: item.buktiTransferUrl!, trx: item.nomorTransaksi })}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-amber-600 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat Bukti</span>
                      </button>
                    )}

                    {isPending && (
                      <>
                        <button
                          onClick={() => {
                            setActionItem({ item, action: 'REJECT' });
                            setAdminNote('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 border border-rose-200 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                        <button
                          onClick={() => {
                            setActionItem({ item, action: 'APPROVE' });
                            setAdminNote('Bukti transfer telah divalidasi ke rekening kas cabang');
                          }}
                          className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Setujui</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={!!actionItem}
        onClose={() => setActionItem(null)}
        title={actionItem?.action === 'APPROVE' ? 'Setujui Setoran Tabungan' : 'Tolak Setoran Tabungan'}
        subtitle={`Nomor: ${actionItem?.item.nomorTransaksi} • ${actionItem?.item.namaLengkap}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <p className="text-xs text-slate-500">Nominal yang akan diproses:</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{formatRupiah(actionItem?.item.nominal)}</p>
            <p className="text-xs text-slate-500 mt-2">
              {actionItem?.action === 'APPROVE'
                ? 'Saldo atlet akan bertambah tepat satu kali dan dicatat dalam mutasi kas perguruan.'
                : 'Setoran akan ditolak dan saldo atlet tidak akan berubah.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan / Alasan Pemeriksa *
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Contoh: Dana telah masuk di rekening BCA Cabang IKS PI"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              onClick={() => setActionItem(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              Batal
            </button>
            <button
              onClick={handleProcess}
              disabled={processing}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                actionItem?.action === 'APPROVE'
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-rose-500 hover:bg-rose-400 text-white'
              }`}
            >
              {processing ? (
                <span className="inline-block w-4 h-4 border-2 border-slate-200 border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <span>Konfirmasi {actionItem?.action === 'APPROVE' ? 'Setujui' : 'Tolak'}</span>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Proof Viewer */}
      <ProofModal
        isOpen={!!selectedProof}
        onClose={() => setSelectedProof(null)}
        imageUrl={selectedProof?.url}
        nomorTransaksi={selectedProof?.trx}
      />

      {/* Admin Deposit Modal */}
      <AdminDepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        onSuccess={fetchDeposits}
      />
    </div>
  );
};
