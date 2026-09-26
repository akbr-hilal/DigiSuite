import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SupportTicketService } from './support-ticket.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';

@ApiTags('Support Ticket Categories & Helpdesk Inbox Management')
@Controller('support-tickets')
export class SupportTicketController {
  constructor(private readonly ticketService: SupportTicketService) {}

  // ==========================================
  // 1. MASTER KATEGORI TIKET & SLA (PUBLIC & SUPERADMIN)
  // ==========================================

  @Get('categories')
  getActiveCategories() {
    return this.ticketService.getActiveCategories();
  }

  @Get('categories/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  getAllCategories() {
    return this.ticketService.getAllCategories();
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan kategori tiket support baru (SuperAdmin)' })
  createCategory(@Body() dto: any) {
    return this.ticketService.createCategory(dto);
  }

  @Put('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah kategori tiket support (SuperAdmin)' })
  updateCategory(@Param('id') id: string, @Body() dto: any) {
    return this.ticketService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus kategori tiket support (SuperAdmin)' })
  deleteCategory(@Param('id') id: string) {
    return this.ticketService.deleteCategory(id);
  }

  // ==========================================
  // 2. SUBMITTED TICKETS & HELPDESK INBOX (DYNAMIC REALTIME)
  // ==========================================

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengirim tiket kendala baru (Tenant Owner / User)' })
  createTicket(@Request() req: any, @Body() dto: any) {
    return this.ticketService.createTicket(req.user, dto);
  }

  @Get('my-tickets')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan histori tiket milik tenant saat ini' })
  getTenantTickets(@Request() req: any) {
    const tenantId = req.user?.tenantId;
    if (!tenantId) return [];
    return this.ticketService.getTenantTickets(tenantId);
  }

  @Get('inbox')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan seluruh tiket masuk dari semua tenant (SuperAdmin Helpdesk Console)' })
  getAllTickets() {
    return this.ticketService.getAllTickets();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan detail percakapan tiket tunggal secara real-time' })
  getTicketById(@Param('id') id: string) {
    return this.ticketService.getTicketById(id);
  }

  @Post(':id/replies')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan balasan percakapan pada tiket (Tenant atau SuperAdmin)' })
  addReply(@Param('id') id: string, @Request() req: any, @Body() dto: any) {
    return this.ticketService.addReply(id, req.user, dto);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah status tiket & penugasan staf internal (SuperAdmin)' })
  updateTicketStatus(@Param('id') id: string, @Body() dto: any) {
    return this.ticketService.updateTicketStatus(id, dto);
  }
}
