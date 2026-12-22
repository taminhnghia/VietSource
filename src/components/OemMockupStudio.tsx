import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ImagePlus,
  Layers,
  Package,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory, SupplierStorefront } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { createRfqRequest } from '../services/tradeService';
import { BRAND_ASSETS } from '../data/seedCatalog';

interface OemMockupStudioProps {
  mySuppliers?: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
  onRfqCreated?: () => Promise<void>;
}

type PackagingTemplateId = 'coffee_pouch' | 'gift_tin' | 'export_carton' | 'hang_tag';
type FinishId = 'pearl_white' | 'royal_sapphire' | 'natural_kraft' | 'matte_obsidian' | 'azure_mist';

interface PackagingTemplate {
  id: PackagingTemplateId;
  nameVi: string;
  nameEn: string;
  category: ProductCategory;
  defaultSubVi: string;
  defaultSubEn: string;
  defaultWeight: string;
  moq: number;
  unitCostUsd: number;
  leadDays: number;
}

interface FinishOption {
  id: FinishId;
  labelVi: string;
  labelEn: string;
  bodyHex: string;
  shadeHex: string;
  highlightHex: string;
  textColor: string;
  subTextColor: string;
  borderHex: string;
}

const TEMPLATES: PackagingTemplate[] = [
  {
    id: 'coffee_pouch',
    nameVi: 'Túi Van Cà Phê 1kg',
    nameEn: '1kg Valve Coffee Pouch',
    category: 'agri_coffee',
    defaultSubVi: '100% Robusta & Arabica Tây Nguyên',
    defaultSubEn: 'Single-Origin Vietnam Highlands Roast',
    defaultWeight: 'NET WT 1000G (35.2 OZ)',
    moq: 500,
    unitCostUsd: 0.42,
    leadDays: 12,
  },
  {
    id: 'gift_tin',
    nameVi: 'Hộp Thiếc / Quà Tặng Xuất Khẩu',
    nameEn: 'Export Gift Tin Canister',
    category: 'packaging_logistics',
    defaultSubVi: 'Hộp thiếc ép nổi chuẩn thực phẩm EU',
    defaultSubEn: 'Embossed Food-Grade Export Tin',
    defaultWeight: 'NET WT 500G · FOOD SAFE',
    moq: 1000,
    unitCostUsd: 1.35,
    leadDays: 18,
  },
  {
    id: 'export_carton',
    nameVi: 'Thùng Carton Xuất Khẩu 5 Lớp',
    nameEn: '5-Ply Export Master Carton',
    category: 'packaging_logistics',
    defaultSubVi: 'Chống ẩm đường biển · Chuẩn ISTA-3A',
    defaultSubEn: 'Moisture-Resistant Ocean Freight Box',
    defaultWeight: 'GW: 18.5 KG · MADE IN VIETNAM',
    moq: 300,
    unitCostUsd: 1.15,
    leadDays: 7,
  },
  {
    id: 'hang_tag',
    nameVi: 'Nhãn Dệt May & Thẻ Treo Gốm Sứ',
    nameEn: 'Garment & Ceramic Hang-Tag',
    category: 'garment_textile',
    defaultSubVi: 'Giấy mỹ thuật ép kim & dây cotton hữu cơ',
    defaultSubEn: 'Foil-Stamped Cotton Art Card Tag',
    defaultWeight: 'OEKO-TEX 100 · VIETNAM CRAFT',
    moq: 2000,
    unitCostUsd: 0.14,
    leadDays: 6,
  },
];

const FINISHES: FinishOption[] = [
  {
    id: 'pearl_white',
    labelVi: 'Trắng Sứ Cao Cấp',
    labelEn: 'Pearl Matte White',
    bodyHex: '#F8FAFC',
    shadeHex: '#E2E8F0',
    highlightHex: '#FFFFFF',
    textColor: '#0F294A',
    subTextColor: '#475569',
    borderHex: '#CBD5E1',
  },
  {
    id: 'royal_sapphire',
    labelVi: 'Xanh Lam Hoàng Gia',
    labelEn: 'Royal Maritime Sapphire',
    bodyHex: '#0F294A',
    shadeHex: '#07172C',
    highlightHex: '#1D4ED8',
    textColor: '#FFFFFF',
    subTextColor: '#BAE6FD',
    borderHex: '#1E3A8A',
  },
  {
    id: 'natural_kraft',
    labelVi: 'Giấy Kraft Tự Nhiên',
    labelEn: 'Natural Eco Kraft',
    bodyHex: '#D8B88C',
    shadeHex: '#B69162',
    highlightHex: '#E9D2B0',
    textColor: '#2E1F11',
    subTextColor: '#5C4024',
    borderHex: '#B69162',
  },
  {
    id: 'azure_mist',
    labelVi: 'Xanh Thiên Thanh',
    labelEn: 'Luminous Azure Mist',
    bodyHex: '#E0F2FE',
    shadeHex: '#BAE6FD',
    highlightHex: '#F0F9FF',
    textColor: '#0F294A',
    subTextColor: '#0369A1',
    borderHex: '#7DD3FC',
  },
  {
    id: 'matte_obsidian',
    labelVi: 'Đen Nhám Xuất Khẩu',
    labelEn: 'Matte Export Charcoal',
    bodyHex: '#1B2230',
    shadeHex: '#0F141E',
    highlightHex: '#334155',
    textColor: '#F8FAFC',
    subTextColor: '#94A3B8',
    borderHex: '#334155',
  },
];

export function OemMockupStudio({
  lang,
  currency,
  onRfqCreated,
}: OemMockupStudioProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [templateId, setTemplateId] = useState<PackagingTemplateId>('coffee_pouch');
  const [finishId, setFinishId] = useState<FinishId>('pearl_white');
  const [brandName, setBrandName] = useState('NORDIC HARVEST');
  const [tagline, setTagline] = useState(
    isVi ? '100% Robusta & Arabica Tây Nguyên' : 'Single-Origin Vietnam Highlands Roast',
  );
  const [weightLine, setWeightLine] = useState('NET WT 1000G (35.2 OZ)');
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(BRAND_ASSETS.logo);
  const [logoScale, setLogoScale] = useState(85);
  const [logoOffsetY, setLogoOffsetY] = useState(0);
  const [tiltDeg, setTiltDeg] = useState(-8);
  const [targetQty, setTargetQty] = useState(1500);
  const [destinationPort, setDestinationPort] = useState('Cảng Rotterdam, Hà Lan');

  const [exporting, setExporting] = useState(false);
  const [sendingRfq, setSendingRfq] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const template = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
  const finish = FINISHES.find((f) => f.id === finishId) || FINISHES[0];

  const handleSelectTemplate = (nextId: PackagingTemplateId) => {
    const next = TEMPLATES.find((t) => t.id === nextId) || TEMPLATES[0];
    setTemplateId(nextId);
    setTagline(isVi ? next.defaultSubVi : next.defaultSubEn);
    setWeightLine(next.defaultWeight);
    setTargetQty(Math.max(next.moq, next.moq * 2));
  };

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setNotice({
        ok: false,
        text: isVi ? 'Vui lòng chọn tệp logo dưới 4MB.' : 'Please upload a logo image under 4MB.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
        setNotice({
          ok: true,
          text: isVi
            ? 'Đã nạp logo thương hiệu lên bao bì 3D!'
            : 'Brand logo applied to 3D packaging preview!',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportPng = async () => {
    setExporting(true);
    setNotice(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1200;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Studio Pearl Background Gradient
      const bg = ctx.createLinearGradient(0, 0, 1200, 1200);
      bg.addColorStop(0, '#F8FAFC');
      bg.addColorStop(0.55, '#EEF5FF');
      bg.addColorStop(1, '#E2ECF9');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 1200);

      // Floor ambient contact shadow
      ctx.save();
      ctx.fillStyle = 'rgba(15, 41, 74, 0.16)';
      ctx.beginPath();
      ctx.ellipse(600, 1020, 290, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Packaging silhouette coordinates
      let x = 330;
      let y = 160;
      let w = 540;
      let h = 820;
      let radius = 44;
      if (templateId === 'gift_tin') {
        x = 360;
        y = 220;
        w = 480;
        h = 740;
        radius = 36;
      } else if (templateId === 'export_carton') {
        x = 240;
        y = 280;
        w = 720;
        h = 640;
        radius = 18;
      } else if (templateId === 'hang_tag') {
        x = 390;
        y = 200;
        w = 420;
        h = 760;
        radius = 28;
      }

      // Draw rounded packaging body with 3D cylindrical / directional lighting
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(x, y, x + w, y + 60);
      bodyGrad.addColorStop(0, finish.shadeHex);
      bodyGrad.addColorStop(0.22, finish.bodyHex);
      bodyGrad.addColorStop(0.52, finish.highlightHex);
      bodyGrad.addColorStop(0.84, finish.bodyHex);
      bodyGrad.addColorStop(1, finish.shadeHex);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = finish.borderHex;
      ctx.stroke();

      // Template-specific structural details
      if (templateId === 'coffee_pouch') {
        // Heat-seal top rim & tear line
        ctx.fillStyle = 'rgba(15, 41, 74, 0.08)';
        ctx.fillRect(x + 2, y + 62, w - 4, 6);
        // Degassing valve
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 145, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 41, 74, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (templateId === 'gift_tin') {
        // Metallic brushed lid band
        const lidGrad = ctx.createLinearGradient(x, y, x + w, y);
        lidGrad.addColorStop(0, '#94A3B8');
        lidGrad.addColorStop(0.45, '#F1F5F9');
        lidGrad.addColorStop(1, '#64748B');
        ctx.fillStyle = lidGrad;
        ctx.beginPath();
        ctx.roundRect(x - 10, y - 10, w + 20, 110, 24);
        ctx.fill();
      } else if (templateId === 'export_carton') {
        // Carton center tape seam
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x, y + 68, w, 46);
      } else if (templateId === 'hang_tag') {
        // Brass eyelet hole
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 72, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#EEF5FF';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#94A3B8';
        ctx.stroke();
      }

      // Inner print area
      const centerX = x + w / 2;
      const logoCenterY = y + h * 0.39 + logoOffsetY * 2.2;
      const logoSize = Math.round(180 * (logoScale / 100));

      if (logoDataUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(
              centerX - logoSize / 2,
              logoCenterY - logoSize / 2,
              logoSize,
              logoSize,
              24,
            );
            ctx.clip();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(
              centerX - logoSize / 2,
              logoCenterY - logoSize / 2,
              logoSize,
              logoSize,
            );
            ctx.drawImage(
              img,
              centerX - logoSize / 2 + 10,
              logoCenterY - logoSize / 2 + 10,
              logoSize - 20,
              logoSize - 20,
            );
            ctx.restore();
            resolve();
          };
          img.onerror = () => resolve();
          img.src = logoDataUrl;
        });
      }

      // Typography on packaging
      ctx.textAlign = 'center';
      ctx.fillStyle = finish.textColor;
      ctx.font = '700 44px Inter, system-ui, sans-serif';
      ctx.fillText((brandName || 'YOUR BRAND').toUpperCase(), centerX, y + h * 0.65, w - 90);

      ctx.fillStyle = finish.subTextColor;
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      ctx.fillText(tagline, centerX, y + h * 0.72, w - 100);

      // Accent rule
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(centerX - 60, y + h * 0.77, 120, 4);

      ctx.fillStyle = finish.subTextColor;
      ctx.font = '600 20px monospace';
      ctx.fillText(weightLine, centerX, y + h * 0.85, w - 100);

      ctx.restore();

      // Subtle studio footer watermark
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = '600 20px Inter, system-ui, sans-serif';
      ctx.fillText(
        `VietSource Global · OEM 3D Studio · ${isVi ? template.nameVi : template.nameEn}`,
        48,
        1148,
      );

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `vietsource-oem-${templateId}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setNotice({
        ok: true,
        text: isVi
          ? 'Đã xuất file ảnh Mockup OEM PNG độ phân giải 1200×1200px!'
          : 'Exported high-resolution 1200×1200px OEM PNG mockup!',
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleSendOemRfq = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSendingRfq(true);
    setNotice(null);
    try {
      const qty = Math.max(template.moq, targetQty);
      const rfqTitle = isVi
        ? `Gia công OEM ${template.nameVi} — Nhãn hiệu ${brandName || 'Riêng'}`
        : `Private-Label OEM ${template.nameEn} — ${brandName || 'Custom Brand'}`;

      await createRfqRequest({
        buyerName:
          profile?.companyName ||
          profile?.displayName ||
          user.displayName ||
          (isVi ? 'Doanh nghiệp đặt OEM' : 'Global OEM Buyer'),
        buyerCountry: profile?.country || (isVi ? 'Việt Nam / Xuất khẩu' : 'International'),
        title: rfqTitle,
        category: template.category,
        targetQty: qty,
        unit: isVi ? 'chiếc' : 'pcs',
        targetPriceUsd: Number(template.unitCostUsd.toFixed(2)),
        incoterm: 'FOB',
        destinationPort: destinationPort || 'Cảng Cát Lái / Rotterdam',
        details: isVi
          ? `Mẫu thiết kế từ Phòng OEM 3D VietSource: Kiểu bao bì ${template.nameVi}, chất liệu ${finish.labelVi}, tên nhãn "${brandName}", khẩu hiệu "${tagline}", quy cách "${weightLine}". Yêu cầu nhà máy in mẫu duyệt trước sản xuất hàng loạt.`
          : `Created in VietSource OEM 3D Studio: ${template.nameEn}, finish ${finish.labelEn}, brand "${brandName}", tagline "${tagline}", print line "${weightLine}". Requesting pre-production proof sample.`,
      });
      setNotice({
        ok: true,
        text: isVi
          ? `Đã gửi Yêu cầu Báo giá gia công OEM (${qty.toLocaleString()} chiếc) lên Sàn Báo giá (RFQ)!`
          : `Sent OEM manufacturing RFQ (${qty.toLocaleString()} pcs) to live Vietnamese factories!`,
      });
      await onRfqCreated?.();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to submit OEM RFQ.',
      });
    } finally {
      setSendingRfq(false);
    }
  };

  const estOrderTotalUsd = Math.max(template.moq, targetQty) * template.unitCostUsd;

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-gradient-to-br from-white via-[#F8FAFF] to-[#EEF5FF] border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
            <Sparkles className="w-3.5 h-3.5" />
            {isVi
              ? 'Phòng Thử Mẫu & In Nhãn Riêng OEM 3D Trực Quan'
              : 'Private-Label OEM 3D Packaging Mockup Studio'}
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Tải logo thương hiệu · Xem trước bao bì 3D · Gửi xưởng gia công ngay'
              : 'Upload Your Logo · Preview 3D Packaging · Send Directly to Vietnam Factories'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            {isVi
              ? 'Khách nhập khẩu thử phối màu, in nhãn riêng trên túi cà phê, hộp thiếc, thùng carton 5 lớp hoặc thẻ treo dệt may, tải ảnh PNG 1200px và gửi lệnh sản xuất OEM tới nhà máy Việt Nam chỉ với 1 chạm.'
              : 'Customize coffee pouches, export tins, 5-ply ocean cartons, or garment hang-tags in real time, export 1200px PNG proofs, and dispatch OEM RFQs in one click.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPng}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#1D4ED8]" />
            {exporting
              ? isVi
                ? 'Đang xuất PNG...'
                : 'Exporting PNG...'
              : isVi
                ? 'Tải Mockup PNG (1200px)'
                : 'Download PNG (1200px)'}
          </button>
          <button
            type="button"
            onClick={handleSendOemRfq}
            disabled={sendingRfq}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors shadow-xs disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {sendingRfq
              ? isVi
                ? 'Đang gửi RFQ...'
                : 'Sending RFQ...'
              : isVi
                ? 'Gửi Yêu cầu In mẫu OEM'
                : 'Send OEM Sample RFQ'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Main Split Workspace: Interactive 3D Stage (7 cols) + Customizer Controls (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live 3D Packaging Stage */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.03)]">
          {/* Template Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TEMPLATES.map((tpl) => {
              const active = tpl.id === templateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F294A] shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold leading-snug">
                    {isVi ? tpl.nameVi : tpl.nameEn}
                  </div>
                  <div className="mt-1 text-[11px] font-mono-num text-[#1D4ED8]">
                    MOQ {tpl.moq.toLocaleString()} · {formatMoney(tpl.unitCostUsd, currency)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3D Lighting Viewport */}
          <div className="relative min-h-[420px] sm:min-h-[470px] rounded-2xl bg-gradient-to-br from-[#F8FAFC] via-[#EEF5FF] to-[#E2ECF9] border border-[#DCE7F7] flex flex-col items-center justify-center p-6 overflow-hidden">
            {/* Subtle studio grid backdrop */}
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-40 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(#94A3B8 0.8px, transparent 0.8px)',
                backgroundSize: '20px 20px',
              }}
            />

            {/* 3D Perspective Packaging Object */}
            <div
              className="relative z-10 transition-transform duration-300 ease-out"
              style={{
                perspective: '1100px',
              }}
            >
              <div
                className="relative transition-all duration-300 flex flex-col items-center justify-between text-center select-none"
                style={{
                  width:
                    templateId === 'export_carton'
                      ? '310px'
                      : templateId === 'hang_tag'
                        ? '210px'
                        : templateId === 'gift_tin'
                          ? '235px'
                          : '255px',
                  height:
                    templateId === 'export_carton'
                      ? '265px'
                      : templateId === 'hang_tag'
                        ? '340px'
                        : templateId === 'gift_tin'
                          ? '330px'
                          : '360px',
                  borderRadius:
                    templateId === 'export_carton'
                      ? '10px'
                      : templateId === 'hang_tag'
                        ? '16px'
                        : '22px',
                  background: `linear-gradient(108deg, ${finish.shadeHex} 0%, ${finish.bodyHex} 24%, ${finish.highlightHex} 50%, ${finish.bodyHex} 82%, ${finish.shadeHex} 100%)`,
                  border: `1.5px solid ${finish.borderHex}`,
                  transform: `rotateY(${tiltDeg}deg) rotateX(3deg)`,
                  boxShadow:
                    tiltDeg < 0
                      ? '16px 26px 40px rgba(15, 41, 74, 0.22), inset 2px 0 8px rgba(255,255,255,0.4)'
                      : '-16px 26px 40px rgba(15, 41, 74, 0.22), inset -2px 0 8px rgba(255,255,255,0.4)',
                  padding: templateId === 'export_carton' ? '26px 22px 20px' : '22px 20px 24px',
                }}
              >
                {/* Structural Top Feature per Packaging Type */}
                {templateId === 'coffee_pouch' && (
                  <div className="w-full space-y-2.5">
                    <div className="w-full h-[2px] bg-black/10 rounded-full" />
                    <div className="mx-auto w-5 h-5 rounded-full border border-black/15 bg-black/10 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
                    </div>
                  </div>
                )}

                {templateId === 'gift_tin' && (
                  <div
                    className="w-[calc(100%+12px)] -mt-[23px] h-11 rounded-t-[18px] border-b border-slate-400/60"
                    style={{
                      background:
                        'linear-gradient(90deg, #94A3B8 0%, #F8FAFC 42%, #CBD5E1 75%, #64748B 100%)',
                    }}
                  />
                )}

                {templateId === 'export_carton' && (
                  <div className="w-full -mt-2 h-5 bg-white/25 border-y border-black/10 flex items-center justify-center text-[9px] font-mono-num tracking-widest uppercase text-black/45">
                    VIETSOURCE EXPORT SEAL
                  </div>
                )}

                {templateId === 'hang_tag' && (
                  <div className="w-6 h-6 rounded-full bg-[#EEF5FF] border-2 border-slate-400 shadow-inner" />
                )}

                {/* Logo Artwork Slot */}
                <div
                  className="flex items-center justify-center my-auto transition-all"
                  style={{
                    transform: `translateY(${logoOffsetY}px)`,
                  }}
                >
                  {logoDataUrl ? (
                    <div
                      className="rounded-xl bg-white/95 p-2 shadow-sm border border-black/5 flex items-center justify-center overflow-hidden"
                      style={{
                        width: `${Math.round(92 * (logoScale / 100))}px`,
                        height: `${Math.round(92 * (logoScale / 100))}px`,
                      }}
                    >
                      <img
                        src={logoDataUrl}
                        alt="OEM Logo Preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div
                      className="rounded-xl border border-dashed border-current/40 flex items-center justify-center text-[10px] font-semibold px-3 py-4"
                      style={{ color: finish.subTextColor }}
                    >
                      {isVi ? 'Vùng in Logo' : 'Logo Zone'}
                    </div>
                  )}
                </div>

                {/* Printed Brand Typography */}
                <div className="w-full space-y-1.5 pt-2">
                  <div
                    className="font-bold tracking-wider uppercase truncate"
                    style={{
                      color: finish.textColor,
                      fontSize: templateId === 'hang_tag' ? '14px' : '16px',
                    }}
                  >
                    {brandName || 'YOUR BRAND'}
                  </div>
                  <div
                    className="text-[11px] leading-snug line-clamp-2"
                    style={{ color: finish.subTextColor }}
                  >
                    {tagline}
                  </div>
                  <div className="mx-auto w-10 h-[2px] bg-[#0284C7] my-1.5" />
                  <div
                    className="text-[10px] font-mono-num font-semibold tracking-wide uppercase truncate"
                    style={{ color: finish.subTextColor }}
                  >
                    {weightLine}
                  </div>
                </div>
              </div>
            </div>

            {/* Ambient Floor Shadow */}
            <div
              aria-hidden="true"
              className="mt-6 w-56 h-5 rounded-full bg-[#0F294A]/15 blur-md"
            />

            {/* 3D Angle Control Strip */}
            <div className="mt-4 w-full max-w-md flex items-center justify-between gap-3 bg-white/90 backdrop-blur-xs border border-slate-200 rounded-xl px-3.5 py-2 text-xs">
              <span className="font-semibold text-slate-700 whitespace-nowrap">
                {isVi ? 'Góc xoay 3D' : '3D Angle'}
              </span>
              <input
                type="range"
                min={-24}
                max={24}
                value={tiltDeg}
                onChange={(e) => setTiltDeg(Number(e.target.value))}
                className="flex-1 accent-[#1D4ED8]"
              />
              <span className="font-mono-num text-slate-600 w-9 text-right">{tiltDeg}°</span>
              <button
                type="button"
                onClick={() => setTiltDeg(0)}
                className="text-slate-500 hover:text-[#1D4ED8]"
                title={isVi ? 'Đưa về chính diện' : 'Reset angle'}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Live OEM Cost & Production Summary */}
          <div className="grid grid-cols-3 gap-3 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
            <div>
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Đơn giá in OEM ước tính' : 'Est. OEM Unit Cost'}
              </div>
              <div className="text-sm sm:text-base font-bold font-mono-num text-[#0F294A]">
                {formatMoney(template.unitCostUsd, currency)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Tổng lô dự kiến' : 'Est. Batch Total'}
              </div>
              <div className="text-sm sm:text-base font-bold font-mono-num text-[#1D4ED8]">
                {formatMoney(estOrderTotalUsd, currency)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Ra mẫu thực tế' : 'Sample Proof Time'}
              </div>
              <div className="text-sm sm:text-base font-bold font-mono-num text-[#0284C7]">
                {template.leadDays} {isVi ? 'ngày' : 'days'}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Customizer Control Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.03)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F294A] pb-3 border-b border-slate-100">
            <Layers className="w-4 h-4 text-[#1D4ED8]" />
            {isVi ? 'Tùy chỉnh Logo & Chất liệu Bao bì' : 'Customize Logo & Packaging Finish'}
          </div>

          {/* Logo Uploader */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 block">
              {isVi ? 'Logo thương hiệu của bạn (PNG / JPG / SVG)' : 'Your Brand Logo (PNG / JPG / SVG)'}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadLogo}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {isVi ? 'Tải Logo từ máy' : 'Upload Logo'}
              </button>
              <button
                type="button"
                onClick={() => setLogoDataUrl(BRAND_ASSETS.logo)}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
              >
                {isVi ? 'Logo mẫu' : 'Sample Logo'}
              </button>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setLogoDataUrl(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isVi ? 'Gỡ' : 'Clear'}
                </button>
              )}
            </div>
          </div>

          {/* Material / Color Swatches */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              {isVi ? 'Màu sắc & Chất liệu bề mặt' : 'Packaging Color & Surface Finish'}
            </span>
            <div className="grid grid-cols-5 gap-2">
              {FINISHES.map((opt) => {
                const active = opt.id === finishId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFinishId(opt.id)}
                    title={isVi ? opt.labelVi : opt.labelEn}
                    className={`p-1.5 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                      active
                        ? 'border-[#1D4ED8] ring-2 ring-[#BFDBFE] bg-[#EFF6FF]/60'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg border border-black/15 block"
                      style={{ backgroundColor: opt.bodyHex }}
                    />
                    <span className="text-[10px] font-medium text-slate-700 truncate w-full text-center">
                      {(isVi ? opt.labelVi : opt.labelEn).split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders: Scale & Position */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">
                  {isVi ? 'Cỡ Logo' : 'Logo Scale'}
                </span>
                <span className="font-mono-num text-slate-500">{logoScale}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={135}
                value={logoScale}
                onChange={(e) => setLogoScale(Number(e.target.value))}
                className="w-full accent-[#1D4ED8]"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span className="font-medium text-slate-700">
                  {isVi ? 'Vị trí dọc' : 'Vertical Offset'}
                </span>
                <span className="font-mono-num text-slate-500">{logoOffsetY}px</span>
              </div>
              <input
                type="range"
                min={-24}
                max={24}
                value={logoOffsetY}
                onChange={(e) => setLogoOffsetY(Number(e.target.value))}
                className="w-full accent-[#1D4ED8]"
              />
            </label>
          </div>

          {/* Typography Fields */}
          <div className="space-y-3">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Tên thương hiệu in nổi' : 'Printed Brand Name'}
              </span>
              <input
                type="text"
                maxLength={40}
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#1D4ED8]"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Mô tả sản phẩm / Khẩu hiệu' : 'Product Subtitle / Tagline'}
              </span>
              <input
                type="text"
                maxLength={70}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#1D4ED8]"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Dòng định lượng & xuất xứ' : 'Net Weight & Origin Line'}
              </span>
              <input
                type="text"
                maxLength={50}
                value={weightLine}
                onChange={(e) => setWeightLine(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#1D4ED8]"
              />
            </label>
          </div>

          {/* Batch Qty & Port for 1-Click OEM RFQ */}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? `Số lượng đặt (≥ ${template.moq})` : `Order Qty (≥ ${template.moq})`}
              </span>
              <input
                type="number"
                min={template.moq}
                step={100}
                value={targetQty}
                onChange={(e) => setTargetQty(Number(e.target.value) || template.moq)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Cảng nhận hàng' : 'Destination Port'}
              </span>
              <input
                type="text"
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <Package className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <span>
              {isVi
                ? 'Các xưởng bao bì & gia công Việt Nam đạt chuẩn ISO 9001, FSC và BRCGS sẽ nhận thông số 3D này và gửi báo giá cùng mẫu in thử trong 24 giờ.'
                : 'ISO 9001, FSC, and BRCGS certified Vietnamese factories receive your 3D specs and reply with sample proofs within 24 hours.'}
            </span>
          </div>
        </div>
      </div>

      {/* V4.9 OEM & Private Label End-to-End 10-Stage Workflow */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0F294A]">
            {isVi ? 'Quy trình dự án OEM & Private Label (10 bước)' : 'OEM & Private Label Workflow (10 Stages)'}
          </h3>
          <span className="text-[11px] text-slate-500">
            {isVi ? 'Liên kết trực tiếp với Smart Trade Room' : 'Linked to Smart Trade Room'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5 text-[11px]">
          {(isVi
            ? [
                '1. Ý tưởng',
                '2. Thông số',
                '3. Ghép xưởng',
                '4. Làm mẫu',
                '5. Bao bì',
                '6. Báo giá',
                '7. Duyệt mẫu',
                '8. Sản xuất',
                '9. Kiểm định',
                '10. Giao hàng',
              ]
            : [
                '1. Concept',
                '2. Spec',
                '3. Match',
                '4. Sample',
                '5. Packaging',
                '6. Quote',
                '7. Approval',
                '8. Production',
                '9. Inspection',
                '10. Delivery',
              ]
          ).map((step, i) => (
            <div
              key={step}
              className={`p-2 rounded-lg border text-center font-medium ${
                i < 5
                  ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0F294A]'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {step}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
