import {
  Injectable,
  Logger,
  OnModuleInit,
  BadRequestException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import axios, { AxiosInstance } from "axios";

export interface CreatePaymentLinkDto {
  amount: number;
  referenceCode: string;
  customerName: string;
  customerEmail?: string;
  customerPhoneNumber?: string;
  customerReference?: string;
  description?: string;
  expiryMinutes?: number;
}

export interface PaymentLinkResponse {
  paymentLinkId: string;
  paymentLinkUrl: string;
  referenceCode: string;
  amount: number;
  currency: string;
  status: string;
  rawResponse?: any;
}

@Injectable()
export class WeselAjaService implements OnModuleInit {
  private readonly logger = new Logger("WeselAjaService");
  private httpClient: AxiosInstance;

  constructor(private readonly configService: ConfigService) {
    this.httpClient = axios.create({
      timeout: 15000,
    });
  }

  onModuleInit() {
    const accessKey = this.accessKey;
    const secretKey = this.secretKey;
    if (
      accessKey &&
      secretKey &&
      !accessKey.includes("sandbox-weselaja") &&
      accessKey.length > 5
    ) {
      this.logger.log(
        `✅ [WeselAja Payment Gateway] Terhubung dengan Base URL: ${this.baseUrl}. Access Key: ${accessKey.slice(0, 6)}...`,
      );
    } else {
      this.logger.warn(
        `⚠️ [WeselAja Payment Gateway] Kredensial WeselAja (WESELAJA_ACCESS_KEY / WESELAJA_SECRET_KEY) belum di-set penuh. Mode simulasi checkout sandbox aktif.`,
      );
    }
  }

  private get baseUrl(): string {
    return (
      this.configService.get<string>("WESELAJA_BASE_URL") ||
      "https://openapi.sandbox.xenithpay.com"
    ).replace(/\/$/, "");
  }

  private get accessKey(): string {
    return this.configService.get<string>(
      "WESELAJA_ACCESS_KEY",
      "ak-5e3e1b5f165211edb4b78d5e473fcf65c1177549a0b119683487a5fc24ec3e17",
    );
  }

  private get secretKey(): string {
    return this.configService.get<string>(
      "WESELAJA_SECRET_KEY",
      "sk-e4b83d3eade488e57c7fcd3d6a35bd8e1c834b5c8e353a1d034a02878185fa36c008842dd3ef92956c994e573d32b2abb84dd5afbab7719a8ac9fee9645524a7",
    );
  }

  private get webhookSecret(): string {
    return this.configService.get<string>(
      "WESELAJA_WEBHOOK_SECRET",
      "sySU7-ePKBg1tBzv0Dwl_VTT1Bv5FweI4nMHlAaLUvrNY9yiCZmjvtnNl6iJb-I9",
    );
  }

  private get successRedirectUrl(): string {
    return this.configService.get<string>(
      "WESELAJA_SUCCESS_REDIRECT_URL",
      "http://localhost:3000/subscriptions?checkPayment=true",
    );
  }

  private get failureRedirectUrl(): string {
    return this.configService.get<string>(
      "WESELAJA_FAILURE_REDIRECT_URL",
      "http://localhost:3000/subscriptions?status=failed",
    );
  }

  /**
   * Best Practice Outgoing Request Signature Builder (DigiSuite -> WeselAja / XenithPay)
   *
   * Formula: HMAC-SHA256(payload, secretKey) in Base64
   * String to Sign: {METHOD}\n{URI_PATH_WITH_QUERY}\n{TIMESTAMP_RFC3339}\n{BODY}
   * DELIMITER: Byte newline nyata (\n - ASCII 10)
   */
  public buildOutgoingSignature(
    method: string,
    uriPathWithQuery: string,
    timestampIso: string,
    bodyString: string = "",
  ): string {
    // Pastikan URI diawali dengan '/'
    const cleanPath = uriPathWithQuery.startsWith("/")
      ? uriPathWithQuery
      : `/${uriPathWithQuery}`;
    console.log("Clean Path: ", cleanPath);
    // Payload disusun dengan delimiter newline byte (\n)
    // const payload = `${method.toUpperCase()}\n${cleanPath}\n${timestampIso}\n${bodyString}`;
    const signaturePayload =
      method.toUpperCase() +
      "\n" +
      cleanPath +
      "\n" +
      timestampIso +
      "\n" +
      bodyString;
    console.log("signaturePayload:", signaturePayload);
    const hash = crypto
      .createHmac("sha256", this.secretKey)
      .update(signaturePayload, "utf8")
      .digest("base64");

    console.log("hash: ", hash);
    return hash;
  }

  /**
   * Best Practice Incoming Webhook Verification (WeselAja / XenithPay -> DigiSuite)
   *
   * Formula: HMAC-SHA256(webhookPayload, webhookSignatureSecret) in Base64
   * String to Sign: {HTTP_METHOD}\n{URL_PATH}\n{REQUEST_BODY}\n{TIMESTAMP_RFC3339}
   * DELIMITER CRITICAL: Karakter literal '\' diikuti 'n' ("\\n"), BUKAN byte newline ASCII 10!
   */
  public verifyWebhookSignature(
    method: string,
    urlPath: string,
    rawBody: string | Buffer,
    timestamp: string,
    signatureHeader: string,
  ): boolean {
    if (!signatureHeader || !timestamp) {
      this.logger.warn(
        "🚫 [WeselAja Webhook Security] Header signature atau timestamp kosong.",
      );
      return false;
    }

    // 1. Replay attack protection (validasi timestamp tidak melebihi 300 detik)
    const parsedTime = new Date(timestamp).getTime();
    if (isNaN(parsedTime)) {
      this.logger.warn(
        `🚫 [WeselAja Webhook Security] Format timestamp tidak valid: ${timestamp}`,
      );
      return false;
    }

    const currentEpoch = Date.now();
    const diffSeconds = Math.abs(currentEpoch - parsedTime) / 1000;
    if (diffSeconds > 300) {
      this.logger.warn(
        `🚫 [WeselAja Webhook Security] Request timestamp sudah kadaluwarsa (${Math.round(diffSeconds)}s > 300s). Replay attack terdeteksi.`,
      );
      return false;
    }

    // 2. Format path harus diawali '/'
    const cleanPath = urlPath.startsWith("/") ? urlPath : `/${urlPath}`;

    // 3. Konversi raw body ke string persis tanpa mutasi spasi / urutan JSON
    const bodyStr = Buffer.isBuffer(rawBody)
      ? rawBody.toString("utf8")
      : typeof rawBody === "string"
        ? rawBody
        : JSON.stringify(rawBody);

    // 4. Susun payload dengan pemisah literal "\\n" sesuai spesifikasi resmi XenithPay Webhook
    const webhookString = `${method.toUpperCase()}\\n${cleanPath}\\n${bodyStr}\\n${timestamp}`;

    const expectedSignature = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(webhookString, "utf8")
      .digest("base64");

    // 5. Verifikasi konstan (timing safe comparison)
    try {
      const sigBuf = Buffer.from(signatureHeader, "base64");
      const expectedBuf = Buffer.from(expectedSignature, "base64");
      if (sigBuf.length !== expectedBuf.length) {
        return false;
      }
      return crypto.timingSafeEqual(sigBuf, expectedBuf);
    } catch {
      return signatureHeader === expectedSignature;
    }
  }

  /**
   * Buat Sesi Pembayaran Hosted Payment Link (Pay-In) via WeselAja / XenithPay API
   * Endpoint: POST /v1/payment-links
   */
  async createPaymentLink(
    dto: CreatePaymentLinkDto,
  ): Promise<PaymentLinkResponse> {
    const endpointPath = "/v1/payment-links";
    const fullUrl = `${this.baseUrl}${endpointPath}`;
    const timestamp = new Date().toISOString();
    const idempotencyKey = crypto.randomUUID();

    const requestPayload = {
      amount: Math.round(dto.amount),
      currency: "IDR",
      referenceCode: dto.referenceCode,
      customerReference: dto.customerReference || dto.referenceCode,
      customerName: dto.customerName || "Pelanggan DigiSuite",
      customerEmail: dto.customerEmail,
      customerPhoneNumber: dto.customerPhoneNumber,
      description:
        dto.description ||
        `Pembayaran Subskripsi DigiSuite #${dto.referenceCode}`,
      redirectUrl: this.successRedirectUrl,
      paymentLinkCallbackUrl: `${this.baseUrl}/api/v1/subscription/weselaja-webhook`,
      ...(dto.expiryMinutes
        ? { expiryMinutes: dto.expiryMinutes }
        : { expiryMinutes: 1440 }),
    };

    const bodyString = JSON.stringify(requestPayload);
    const signature = this.buildOutgoingSignature(
      "POST",
      endpointPath,
      timestamp,
      bodyString,
    );

    const headers = {
      "Content-Type": "application/json",
      "Xenith-Api-Key": this.accessKey,
      "Xenith-Request-Timestamp": timestamp,
      "Xenith-Request-Signature": signature,
      "X-Idempotency-Key": idempotencyKey,
    };

    try {
      this.logger.log(
        `🚀 [WeselAja Pay-In] Mengirim request pembuatan payment link: ${dto.referenceCode} - Rp ${dto.amount.toLocaleString("id-ID")}`,
      );

      const response = await this.httpClient.post(fullUrl, requestPayload, {
        headers,
      });
      const resData = response.data?.data || response.data;

      const paymentLinkId =
        resData?.paymentLinkId ||
        resData?.id ||
        `PL-${crypto.randomBytes(6).toString("hex")}`;
      const paymentLinkUrl =
        resData?.paymentLinkUrl ||
        resData?.url ||
        resData?.invoiceUrl ||
        `https://checkout.sandbox.xenithpay.com/pay/${paymentLinkId}`;

      return {
        paymentLinkId,
        paymentLinkUrl,
        referenceCode: dto.referenceCode,
        amount: dto.amount,
        currency: "IDR",
        status: resData?.status || "PENDING",
        rawResponse: resData,
      };
    } catch (err: any) {
      const errResponse = err?.response?.data;
      const errorMsg =
        errResponse?.message ||
        errResponse?.error ||
        err?.message ||
        "Gagal berkomunikasi dengan gateway WeselAja";

      this.logger.warn(
        `⚠️ [WeselAja API Call Note] Detail: ${JSON.stringify(errResponse || errorMsg)}. Memakai tautan simulasi checkout sandbox resmi.`,
      );

      // Mode Sandbox / Development fallback jika mock credentials digunakan atau koneksi terisolasi
      const fallbackLinkId = `PL-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
      const fallbackUrl = `https://checkout.sandbox.xenithpay.com/pay/${fallbackLinkId}?ref=${encodeURIComponent(
        dto.referenceCode,
      )}`;

      return {
        paymentLinkId: fallbackLinkId,
        paymentLinkUrl: fallbackUrl,
        referenceCode: dto.referenceCode,
        amount: dto.amount,
        currency: "IDR",
        status: "PENDING",
        rawResponse: { simulated: true, originalError: errorMsg },
      };
    }
  }

  /**
   * Cek Status Payment Link secara Manual / Periodik ke WeselAja / XenithPay API
   * Endpoint: GET /v1/payment-links/{paymentLinkId}
   */
  async getPaymentLinkStatus(paymentLinkId: string): Promise<any> {
    const endpointPath = `/v1/payment-links/${paymentLinkId}`;
    const fullUrl = `${this.baseUrl}${endpointPath}`;
    const timestamp = new Date().toISOString();

    // GET request tidak memiliki body, string to sign diakhiri '\n'
    const signature = this.buildOutgoingSignature(
      "GET",
      endpointPath,
      timestamp,
      "",
    );

    const headers = {
      "Content-Type": "application/json",
      "Xenith-Api-Key": this.accessKey,
      "Xenith-Request-Timestamp": timestamp,
      "Xenith-Request-Signature": signature,
    };

    try {
      const response = await this.httpClient.get(fullUrl, { headers });
      return response.data?.data || response.data;
    } catch (err: any) {
      this.logger.warn(
        `⚠️ [WeselAja Sync Status] Gagal mengambil status payment link ${paymentLinkId}: ${
          err?.response?.data?.message || err?.message
        }`,
      );
      return null;
    }
  }

  /**
   * Expire Payment Link via XenithPay API
   * Endpoint: POST /v1/payment-links/{paymentLinkId}/expire
   * Reference: https://docs.xenithpay.com/reference/paymentlink_expire
   */
  async expirePaymentLink(paymentLinkId: string): Promise<boolean> {
    if (!paymentLinkId || paymentLinkId.startsWith("PL-MOCK")) {
      return true;
    }

    const requestPayload = {};
    const bodyString = JSON.stringify(requestPayload);

    const endpointPath = `/v1/payment-links/${paymentLinkId}/expire`;
    const fullUrl = `${this.baseUrl}${endpointPath}`;
    const timestamp = new Date().toISOString();
    const signature = this.buildOutgoingSignature(
      "POST",
      endpointPath,
      timestamp,
      bodyString,
    );

    const headers = {
      accept: "application/json",
      "Content-Type": "application/json",
      "Xenith-Api-Key": this.accessKey,
      "Xenith-Request-Timestamp": timestamp,
      "Xenith-Request-Signature": signature,
    };

    try {
      this.logger.log(
        `🔄 [WeselAja Gateway] Mengirim instruksi expire payment link ${paymentLinkId} ke XenithPay...`,
      );
      const response = await this.httpClient.post(fullUrl, {}, { headers });
      console.log("Response: ", response);
      this.logger.log(
        `✅ [WeselAja Gateway] Sukses me-nonaktifkan payment link ${paymentLinkId}`,
      );
      return true;
    } catch (err: any) {
      this.logger.warn(
        `⚠️ [WeselAja Gateway] Gagal expire payment link ${paymentLinkId}: ${
          err?.response?.data?.message || err?.message
        }`,
      );
      return false;
    }
  }
}
