import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { MemberType } from '../common/enums/member-type.enum';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private readonly membershipsService: MembershipsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar empresas del usuario' })
  async list(@CurrentUser() user: User) {
    return this.companiesService.findForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear empresa con RUC' })
  async create(@Body() dto: CreateCompanyDto, @CurrentUser() user: User) {
    const company = await this.companiesService.create(dto);
    await this.membershipsService.addMember(company.id, user.id, { memberType: MemberType.ADMIN });
    return company;
  }

  @Get('by-ruc/:ruc')
  @ApiOperation({ summary: 'Buscar empresa por RUC' })
  async findByRuc(@Param('ruc') ruc: string) {
    const company = await this.companiesService.findByRuc(ruc);
    if (!company) return { found: false };
    return { found: true, company };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de empresa' })
  async findOne(@Param('id') id: string) {
    return this.companiesService.findById(id);
  }

  @Post(':id/verify')
  @ApiOperation({ summary: 'Verificar empresa (stub en MVP)' })
  async verify(@Param('id') id: string) {
    return this.companiesService.verify(id);
  }
}
