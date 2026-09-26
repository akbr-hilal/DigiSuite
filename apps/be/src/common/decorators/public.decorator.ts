import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * @Public() — Menandai endpoint sebagai public (tidak perlu JWT).
 *
 * Gunakan bersama JwtAuthGuard yang mengecek metadata ini.
 *
 * Usage:
 * ```ts
 * @Public()
 * @Get('quran/surahs')
 * getSurahs() { ... }
 * ```
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
