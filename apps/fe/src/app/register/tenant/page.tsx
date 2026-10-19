"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Building,
  Store,
  Phone,
  ArrowRight,
  AlertCircle,
  Link2,
  Globe,
  Tag,
  MapPin,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { authApi } from "@/services/api/auth-api";
import { categoryApi, BusinessCategoryItem } from "@/services/api/category-api";
import { toast } from "react-toastify";

const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
};

function TenantSetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ownerId = searchParams.get("ownerId") || "";

  const { setAuthSession } = useAuthStore();

  const [tenantName, setTenantName] = useState("");
  const [slug, setSlug] = useState("");
  const [isCustomSlug, setIsCustomSlug] = useState(false);
  const [tenantCode, setTenantCode] = useState("");
  const [isCustomTenantCode, setIsCustomTenantCode] = useState(false);

  const [businessType, setBusinessType] = useState("Retail & Perdagangan");
  const [waNumber, setWaNumber] = useState("");
  const [initialStoreName, setInitialStoreName] = useState("");
  const [initialStoreCode, setInitialStoreCode] = useState("");
  const [isCustomStoreCode, setIsCustomStoreCode] = useState(false);
  const [initialStoreAddress, setInitialStoreAddress] = useState("");
  const [initialStoreCity, setInitialStoreCity] = useState("");
  const [categoriesList, setCategoriesList] = useState<BusinessCategoryItem[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const generateTenantCode = (name: string): string => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return words
        .map((w) => w[0])
        .join("")
        .slice(0, 4)
        .toUpperCase();
    } else if (name.trim().length >= 3) {
      return name
        .trim()
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 4)
        .toUpperCase();
    }
    return "TEN";
  };

  useEffect(() => {
    categoryApi
      .getActiveCategories()
      .then((data) => {
        setCategoriesList(data);
        if (data.length > 0) {
          setBusinessType(data[0].name);
        }
      })
      .catch((err) => console.error("Failed to load categories:", err));
  }, []);

  const handleTenantNameChange = (val: string) => {
    setTenantName(val);
    if (!isCustomSlug) {
      setSlug(slugify(val));
    }
    if (!isCustomTenantCode) {
      const code = generateTenantCode(val);
      setTenantCode(code);
      if (!isCustomStoreCode) {
        setInitialStoreCode(`${code}-001`);
      }
    }
  };

  const handleSlugChange = (val: string) => {
    setIsCustomSlug(true);
    setSlug(slugify(val));
  };

  const handleTenantCodeKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    const allowedControlKeys = [
      "Backspace",
      "Delete",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Tab",
      "Enter",
      "Home",
      "End",
    ];

    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    if (allowedControlKeys.includes(e.key)) {
      return;
    }

    const input = e.currentTarget;
    const hasSelection =
      (input.selectionEnd ?? 0) - (input.selectionStart ?? 0) > 0;

    if (tenantCode.length >= 4 && !hasSelection) {
      toast.warn("Kode Tenant maksimal 4 huruf.");
    }
  };

  const handleTenantCodeChange = (val: string) => {
    setIsCustomTenantCode(true);
    const cleanCode = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (cleanCode.length > 4) {
      toast.warn("Kode Tenant maksimal 4 huruf.");
    }
    const finalCode = cleanCode.slice(0, 4);
    setTenantCode(finalCode);
    if (!isCustomStoreCode) {
      setInitialStoreCode(`${finalCode || "OUT"}-001`);
    }
  };

  const handleStoreCodeChange = (val: string) => {
    setIsCustomStoreCode(true);
    setInitialStoreCode(val.toUpperCase().replace(/[^A-Z0-9\-]/g, ""));
  };

  const handleSetupTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const data = await authApi.setupTenant({
        ownerId,
        tenantName,
        code: tenantCode || generateTenantCode(tenantName),
        slug: slug || slugify(tenantName),
        businessType,
        businessCategory: businessType,
        waNumber,
        initialStoreName,
        initialStoreCode,
        initialStoreAddress,
        initialStoreCity,
      });

      // Save real user session & tokens to Redux Toolkit store & localStorage
      setAuthSession(data.user, data.accessToken, data.refreshToken);
      toast.success("🎉 Profil usaha dan cabang utama berhasil dikonfigurasi!");

      if (data.user?.isEmailVerified === false) {
        router.push(
          `/verify-email?email=${encodeURIComponent(data.user.email || "")}&ownerId=${data.user.id}&next=tenant_setup`,
        );
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal terhubung ke server DigitaSuite.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-lg space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Image
              src="/logo/logo-digisuite.png"
              alt="DigitaSuite Logo"
              width={160}
              height={45}
              className="h-10 w-auto object-contain brightness-0 invert"
              priority
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0093E5]/10 border border-[#0093E5]/20 text-[#0093E5] text-xs font-bold">
            <Building className="w-3.5 h-3.5" /> Langkah 3 dari 3: Profil
            Perusahaan / Usaha Tenant
          </div>
          <p className="text-xs text-slate-400">
            Langkah terakhir: Lengkapi profil usaha & identitas cabang utama
            untuk mengaktifkan seluruh modul DigitaSuite.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Tenant Setup Form */}
        <form
          onSubmit={handleSetupTenant}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xl"
        >
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-[#0093E5]" /> Nama
              Perusahaan / Toko Usaha
            </label>
            <input
              type="text"
              required
              placeholder="Kopi Kenangan Sejahtera"
              value={tenantName}
              onChange={(e) => handleTenantNameChange(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5] font-medium"
            />
          </div>

          {/* Dedicated Tenant Unique Slug & Short Code Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5 h-5">
                <Link2 className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span>Slug Unik Tenant</span>
              </label>
              <input
                type="text"
                required
                placeholder="kopi-kenangan-sejahtera"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-300 focus:outline-none focus:border-amber-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5 h-5">
                <Tag className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                <span>Kode Tenant</span>
              </label>
              <input
                type="text"
                required
                maxLength={4}
                placeholder="KKSA"
                value={tenantCode}
                onKeyDown={handleTenantCodeKeyDown}
                onChange={(e) => handleTenantCodeChange(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-cyan-300 focus:outline-none focus:border-cyan-400 font-mono uppercase font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#0093E5]" /> Kategori Sektor
              Bisnis
            </label>
            <select
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5]"
            >
              {categoriesList.length === 0 ? (
                <option value="Retail & Perdagangan">
                  Retail & Perdagangan
                </option>
              ) : (
                categoriesList.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#0093E5]" /> Nomor WhatsApp
              Resmi Usaha
            </label>
            <input
              type="text"
              required
              placeholder="081234567890"
              value={waNumber}
              onChange={(e) => setWaNumber(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5] font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5 h-5">
                <Store className="w-3.5 h-3.5 text-[#0093E5] flex-shrink-0" />
                <span>Nama Cabang Pertama</span>
              </label>
              <input
                type="text"
                required
                placeholder="Barokah Balokang"
                value={initialStoreName}
                onChange={(e) => setInitialStoreName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5 h-5">
                <Tag className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span>Kode Cabang Toko</span>
              </label>
              <input
                type="text"
                required
                placeholder="KPN-001"
                value={initialStoreCode}
                onChange={(e) => handleStoreCodeChange(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-300 focus:outline-none focus:border-amber-400 font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5 h-5">
                <MapPin className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                <span>Alamat Lengkap Cabang Utama</span>
              </label>
              <input
                type="text"
                placeholder="Jl. Dewi Sartika No. 12, Kel. Hegarsari"
                value={initialStoreAddress}
                onChange={(e) => setInitialStoreAddress(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5 h-5">
                <Building className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                <span>Kota / Kabupaten</span>
              </label>
              <input
                type="text"
                placeholder="Banjar"
                value={initialStoreCity}
                onChange={(e) => setInitialStoreCity(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] text-white font-extrabold text-xs transition-all shadow-xl flex items-center justify-center gap-2 mt-4"
          >
            {isLoading
              ? "Mengaktifkan Sesi Suite..."
              : "Selesaikan & Masuk Dashboard"}{" "}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function TenantSetupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-xs font-mono">
          Memuat Form Setup Tenant...
        </div>
      }
    >
      <TenantSetupContent />
    </Suspense>
  );
}
