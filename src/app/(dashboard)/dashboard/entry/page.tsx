'use client';
import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
    recordsDB, MeterRecord, MeterType, FaultType,
    FAULT_TYPES, TARIFF_TYPES, METER_MAKES, SUB_DIVISIONS
} from '@/lib/db';

const empty3Phase = () => ({
    mcoPeakKwh: 0, mcoOffPeakKwh: 0,
    meterPeakKwh: 0, meterOffPeakKwh: 0,
    recoveredPeak: 0, recoveredOffPeak: 0, recoveredTotal: 0,
});
const empty1Phase = () => ({
    readingOnMCO: 0, readingOnMeter: 0, difference: 0,
});

interface FormData {
    sNo: string; meterType: MeterType; subDivision: string;
    acNo: string; consumerName: string; tariff: string;
    meterNo: string; make: string; mcoNo: string; date: string;
    faultType: FaultType; meterStatus: string; technicalRemarks: string;
    readings3Phase: ReturnType<typeof empty3Phase>;
    readings1Phase: ReturnType<typeof empty1Phase>;
}

const initForm = (type: MeterType): FormData => ({
    sNo: '', meterType: type,
    subDivision: SUB_DIVISIONS[0],
    acNo: '', consumerName: '', tariff: TARIFF_TYPES[0],
    meterNo: '', make: METER_MAKES[0], mcoNo: '', date: new Date().toISOString().split('T')[0],
    faultType: 'Other', meterStatus: 'Faulty', technicalRemarks: '',
    readings3Phase: empty3Phase(), readings1Phase: empty1Phase(),
});

export default function DataEntryPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const typeParam = (searchParams.get('type') || '3phase') as MeterType;
    const editId = searchParams.get('edit');

    const [form, setForm] = useState<FormData>(initForm(typeParam));
    const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
    const [saved, setSaved] = useState(false);
    const [saving, setSaving] = useState(false);

    // Load for edit
    useEffect(() => {
        if (editId) {
            const rec = recordsDB.getById(editId);
            if (rec) {
                setForm({
                    sNo: rec.sNo, meterType: rec.meterType,
                    subDivision: rec.subDivision, acNo: rec.acNo,
                    consumerName: rec.consumerName, tariff: rec.tariff,
                    meterNo: rec.meterNo, make: rec.make, mcoNo: rec.mcoNo,
                    date: rec.date, faultType: rec.faultType, meterStatus: rec.meterStatus,
                    technicalRemarks: rec.technicalRemarks,
                    readings3Phase: rec.readings3Phase || empty3Phase(),
                    readings1Phase: rec.readings1Phase || empty1Phase(),
                });
            }
        }
    }, [editId]);

    // Auto next S.No
    useEffect(() => {
        if (!editId) {
            const records = recordsDB.getAll();
            const next = records.length + 1;
            setForm(f => ({ ...f, sNo: String(next).padStart(4, '0') }));
        }
    }, [editId]);

    // Auto-calculate 3-phase
    useEffect(() => {
        if (form.meterType === '3phase') {
            const rp = Math.max(0, form.readings3Phase.mcoPeakKwh - form.readings3Phase.meterPeakKwh);
            const ro = Math.max(0, form.readings3Phase.mcoOffPeakKwh - form.readings3Phase.meterOffPeakKwh);
            setForm(f => ({
                ...f,
                readings3Phase: { ...f.readings3Phase, recoveredPeak: rp, recoveredOffPeak: ro, recoveredTotal: rp + ro }
            }));
        }
    }, [
        form.readings3Phase.mcoPeakKwh, form.readings3Phase.mcoOffPeakKwh,
        form.readings3Phase.meterPeakKwh, form.readings3Phase.meterOffPeakKwh,
        form.meterType
    ]);

    // Auto-calculate 1-phase
    useEffect(() => {
        if (form.meterType === '1phase') {
            const diff = Math.max(0, form.readings1Phase.readingOnMCO - form.readings1Phase.readingOnMeter);
            setForm(f => ({ ...f, readings1Phase: { ...f.readings1Phase, difference: diff } }));
        }
    }, [form.readings1Phase.readingOnMCO, form.readings1Phase.readingOnMeter, form.meterType]);

    const setField = (key: keyof FormData, val: any) => setForm(f => ({ ...f, [key]: val }));
    const set3P = (key: string, val: number) => setForm(f => ({ ...f, readings3Phase: { ...f.readings3Phase, [key]: val } }));
    const set1P = (key: string, val: number) => setForm(f => ({ ...f, readings1Phase: { ...f.readings1Phase, [key]: val } }));

    const validate = () => {
        const errs: typeof errors = {};
        if (!form.sNo) errs.sNo = 'Required';
        if (!form.acNo || form.acNo.length !== 14) errs.acNo = 'Must be 14 digits';
        if (!form.consumerName) errs.consumerName = 'Required';
        if (!form.meterNo) errs.meterNo = 'Required';
        if (!form.mcoNo) errs.mcoNo = 'Required';
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setSaving(true);
        setTimeout(() => {
            try {
                const payload = {
                    ...form,
                    createdBy: user?.name || 'Unknown',
                    readings3Phase: form.meterType === '3phase' ? form.readings3Phase : undefined,
                    readings1Phase: form.meterType === '1phase' ? form.readings1Phase : undefined,
                };
                if (editId) {
                    recordsDB.update(editId, payload, user?.name || '');
                } else {
                    recordsDB.create(payload);
                }
                setSaved(true);
                setTimeout(() => { setSaved(false); if (!editId) setForm(initForm(form.meterType)); }, 2500);
            } catch (err) { console.error(err); }
            setSaving(false);
        }, 400);
    };

    const isOp = user?.role === 'operator';

    const InputRow = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
        <div className="form-group">
            <label className="form-label">{label}</label>
            {children}
            {error && <span className="form-error">{error}</span>}
        </div>
    );

    return (
        <div>
            {/* Header */}
            <div className="section-head">
                <div>
                    <h2>{editId ? '✏️ Edit ' : '➕ New '}Meter Record</h2>
                    <span className="sub">{editId ? 'Update existing meter case' : 'Add a new meter case to the system'}</span>
                </div>
                <button className="btn btn-ghost" onClick={() => router.push('/dashboard/records')}>← Back to Records</button>
            </div>

            {/* Meter Type Tabs */}
            <div className="card" style={{ marginBottom: 20, padding: 16 }}>
                <div className="tabs" style={{ maxWidth: 400 }}>
                    <button className={`tab-btn${form.meterType === '3phase' ? ' active' : ''}`}
                        onClick={() => setField('meterType', '3phase')}>
                        ⚡ 3-Phase Static Meter
                    </button>
                    <button className={`tab-btn${form.meterType === '1phase' ? ' active' : ''}`}
                        onClick={() => setField('meterType', '1phase')}>
                        🔌 Single Phase Static Meter
                    </button>
                </div>
            </div>

            {/* Success Banner */}
            {saved && (
                <div style={{
                    background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.4)',
                    color: '#4ade80', padding: '14px 20px', borderRadius: 10, marginBottom: 16,
                    display: 'flex', alignItems: 'center', gap: 10, animation: 'slideUp 0.3s ease'
                }}>
                    ✅ Record {editId ? 'updated' : 'saved'} successfully!
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

                    {/* ── BASIC INFO ── */}
                    <div className="card">
                        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            📋 Basic Information
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                            <InputRow label="S. No" error={errors.sNo}>
                                <input className="form-input" value={form.sNo} onChange={e => setField('sNo', e.target.value)} placeholder="0001" />
                            </InputRow>
                            <InputRow label="Date">
                                <input className="form-input" type="date" value={form.date} onChange={e => setField('date', e.target.value)} />
                            </InputRow>
                            <div style={{ gridColumn: '1/-1' }}>
                                <InputRow label="Sub Division">
                                    <select className="form-select" value={form.subDivision} onChange={e => setField('subDivision', e.target.value)}>
                                        {SUB_DIVISIONS.map(s => <option key={s}>{s}</option>)}
                                    </select>
                                </InputRow>
                            </div>
                            <div style={{ gridColumn: '1/-1' }}>
                                <InputRow label="A/C No (14-digit Reference)" error={errors.acNo}>
                                    <input className="form-input" value={form.acNo}
                                        onChange={e => setField('acNo', e.target.value.replace(/\D/g, '').slice(0, 14))}
                                        placeholder="14-digit account number" maxLength={14} />
                                </InputRow>
                            </div>
                            <div style={{ gridColumn: '1/-1' }}>
                                <InputRow label="Consumer Name" error={errors.consumerName}>
                                    <input className="form-input" value={form.consumerName} onChange={e => setField('consumerName', e.target.value)} placeholder="Enter consumer name" />
                                </InputRow>
                            </div>
                            <InputRow label="Tariff">
                                <select className="form-select" value={form.tariff} onChange={e => setField('tariff', e.target.value)}>
                                    {TARIFF_TYPES.map(t => <option key={t}>{t}</option>)}
                                </select>
                            </InputRow>
                            <InputRow label="Make">
                                <select className="form-select" value={form.make} onChange={e => setField('make', e.target.value)}>
                                    {METER_MAKES.map(m => <option key={m}>{m}</option>)}
                                </select>
                            </InputRow>
                            <InputRow label="Meter No" error={errors.meterNo}>
                                <input className="form-input" value={form.meterNo} onChange={e => setField('meterNo', e.target.value)} placeholder="Meter number" />
                            </InputRow>
                            <InputRow label="MCO No" error={errors.mcoNo}>
                                <input className="form-input" value={form.mcoNo} onChange={e => setField('mcoNo', e.target.value)} placeholder="MCO number" />
                            </InputRow>
                        </div>
                    </div>

                    {/* ── READINGS ── */}
                    <div className="card">
                        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            📏 Meter Readings {form.meterType === '3phase' ? '(3-Phase)' : '(Single Phase)'}
                        </h3>

                        {form.meterType === '3phase' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {/* MCO/CP-34C */}
                                <div>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginBottom: 8, textTransform: 'uppercase' }}>Reading on MCO / CP-34C</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                        <InputRow label="Peak kWh">
                                            <input className="form-input" type="number" value={form.readings3Phase.mcoPeakKwh || ''}
                                                onChange={e => set3P('mcoPeakKwh', +e.target.value)} placeholder="0.00" />
                                        </InputRow>
                                        <InputRow label="Off-Peak kWh">
                                            <input className="form-input" type="number" value={form.readings3Phase.mcoOffPeakKwh || ''}
                                                onChange={e => set3P('mcoOffPeakKwh', +e.target.value)} placeholder="0.00" />
                                        </InputRow>
                                    </div>
                                </div>
                                {/* Meter */}
                                <div>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)', marginBottom: 8, textTransform: 'uppercase' }}>Reading on Meter</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                        <InputRow label="Peak kWh">
                                            <input className="form-input" type="number" value={form.readings3Phase.meterPeakKwh || ''}
                                                onChange={e => set3P('meterPeakKwh', +e.target.value)} placeholder="0.00" />
                                        </InputRow>
                                        <InputRow label="Off-Peak kWh">
                                            <input className="form-input" type="number" value={form.readings3Phase.meterOffPeakKwh || ''}
                                                onChange={e => set3P('meterOffPeakKwh', +e.target.value)} placeholder="0.00" />
                                        </InputRow>
                                    </div>
                                </div>
                                {/* Units Recovered (auto) */}
                                <div style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', borderRadius: 10, padding: 12 }}>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginBottom: 8, textTransform: 'uppercase' }}>⚡ Units Recovered (Auto-Calculated)</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                                        {[
                                            { label: 'Peak', value: form.readings3Phase.recoveredPeak },
                                            { label: 'Off-Peak', value: form.readings3Phase.recoveredOffPeak },
                                            { label: 'TOTAL', value: form.readings3Phase.recoveredTotal },
                                        ].map(r => (
                                            <div key={r.label} style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{r.label}</div>
                                                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent)' }}>{r.value.toFixed(0)}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <InputRow label="Reading on MCO / CP-21C">
                                    <input className="form-input" type="number" value={form.readings1Phase.readingOnMCO || ''}
                                        onChange={e => set1P('readingOnMCO', +e.target.value)} placeholder="0.00" />
                                </InputRow>
                                <InputRow label="Reading on Meter">
                                    <input className="form-input" type="number" value={form.readings1Phase.readingOnMeter || ''}
                                        onChange={e => set1P('readingOnMeter', +e.target.value)} placeholder="0.00" />
                                </InputRow>
                                <div style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>⚡ DIFFERENCE / UNITS RECOVERED</div>
                                    <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--accent)' }}>{form.readings1Phase.difference.toFixed(0)}</div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>kWh</div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ── FAULT/STATUS ── */}
                    <div className="card" style={{ gridColumn: '1/-1' }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            🔧 Meter Status &amp; Fault Details
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
                            <InputRow label="Fault Type">
                                <select className="form-select" value={form.faultType} onChange={e => setField('faultType', e.target.value as FaultType)}>
                                    {FAULT_TYPES.map(f => <option key={f}>{f}</option>)}
                                </select>
                            </InputRow>
                            <InputRow label="Status of Meter">
                                <select className="form-select" value={form.meterStatus} onChange={e => setField('meterStatus', e.target.value)}>
                                    {['Faulty', 'OK', 'Replaced', 'Sent for Testing', 'Condemned'].map(s => <option key={s}>{s}</option>)}
                                </select>
                            </InputRow>
                            <div style={{ gridColumn: '1/-1' }}>
                                <InputRow label="Technical Remarks">
                                    <textarea className="form-textarea" rows={3} value={form.technicalRemarks}
                                        onChange={e => setField('technicalRemarks', e.target.value)}
                                        placeholder="Enter detailed technical remarks, observations, or notes about this meter case..." />
                                </InputRow>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Submit */}
                <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                    <button type="button" className="btn btn-ghost" onClick={() => setForm(initForm(form.meterType))}>
                        🔄 Reset
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => router.push('/dashboard/records')}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? '⏳ Saving...' : editId ? '💾 Update Record' : '💾 Save Record'}
                    </button>
                    {!editId && (
                        <button type="button" className="btn btn-success" onClick={() => router.push('/dashboard/print')}>
                            🖨️ Save & Print
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}
