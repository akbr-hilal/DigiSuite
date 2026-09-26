import { Injectable } from '@nestjs/common';

@Injectable()
export class SubscriptionService {
  private activeModules: string[] = ['DIGIPOS', 'DIGISTOCK'];

  getActiveSubscriptions() {
    return {
      tenantId: 'tenant-demo',
      tenantName: 'PT Sukses Mandiri Jaya',
      activeModules: this.activeModules,
    };
  }

  subscribeModule(moduleCode: string) {
    if (!this.activeModules.includes(moduleCode)) {
      this.activeModules.push(moduleCode);
    }
    return {
      success: true,
      message: `Modul [${moduleCode}] berhasil diaktifkan untuk Tenant!`,
      activeModules: this.activeModules,
    };
  }

  unsubscribeModule(moduleCode: string) {
    this.activeModules = this.activeModules.filter((code) => code !== moduleCode);
    return {
      success: true,
      message: `Subskripsi modul [${moduleCode}] berhasil dibatalkan.`,
      activeModules: this.activeModules,
    };
  }
}
