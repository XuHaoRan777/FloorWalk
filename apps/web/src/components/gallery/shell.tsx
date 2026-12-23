import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  RotateCcw,
  Store,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { BrandMark } from '@/components/brand-mark';
import { PageHeader } from '@/components/console/page-header';
import { SidebarAccountMenu } from '@/components/console/sidebar-account';
import { GallerySection, Specimen, SpecimenGrid } from './kit';

const menuStates = [
  { label: '默认', className: '', active: false },
  { label: '悬停', className: 'is-hover', active: false },
  { label: '当前分区', className: 'is-current', active: true },
  { label: '当前 + 悬停', className: 'is-current is-hover', active: true },
  { label: '键盘焦点', className: 'is-focus', active: false },
];

export function ShellSection() {
  return (
    <GallerySection
      id="shell"
      title="骨架组件"
      description="侧栏、顶栏、页头、返回行、内容外壳与分区标题；结构、data-slot 与 details/summary 一律不动，只换皮肤。"
    >
      <SpecimenGrid className="fw-spec-grid--two">
        <Specimen
          label="C01 侧栏 · 桌面固定态"
          note="真实 Sidebar（collapsible=none）；抽屉态与 1024 断点由 fw040 断言覆盖，结构未改"
          bodyClassName="fw-spec__body--column"
        >
          <SidebarProvider className="fw-sidebar-demo" defaultOpen>
            <Sidebar collapsible="none">
              <SidebarHeader>
                <span className="flex items-center gap-2 px-2 py-1">
                  <BrandMark size={22} />
                  <span className="font-medium">FloorWalk</span>
                </span>
              </SidebarHeader>
              <SidebarContent>
                <nav aria-label="对照页样例导航">
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton isActive>
                        <ClipboardCheck aria-hidden="true" />
                        <span>审核队列</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton>
                        <LayoutDashboard aria-hidden="true" />
                        <span>总部看板</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton>
                        <Store aria-hidden="true" />
                        <span>门店</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton>
                        <CalendarDays aria-hidden="true" />
                        <span>门店日程安排</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </nav>
              </SidebarContent>
              <SidebarFooter className="fw-sidebar-footer">
                <SidebarAccountMenu
                  displayName="周敏"
                  roleText="商家管理员"
                  onProfile={() => undefined}
                  onLogout={() => undefined}
                />
              </SidebarFooter>
            </Sidebar>
          </SidebarProvider>
        </Specimen>
        <Specimen
          label="C01 菜单项 · 四种交互态"
          note="悬停只用中性底；当前分区浅主底 + 主色文字 + 左 2px 主色条；焦点独立 2px 描边"
          bodyClassName="fw-spec__body--column"
        >
          <SidebarProvider className="fw-sidebar-demo" defaultOpen>
            <SidebarMenu className="w-56">
              {menuStates.map((state) => (
                <SidebarMenuItem key={state.label}>
                  <SidebarMenuButton
                    isActive={state.active}
                    className={state.className}
                  >
                    <ClipboardCheck aria-hidden="true" />
                    <span>{state.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarProvider>
        </Specimen>
        <Specimen
          label="C01 账户菜单 · 默认 / 悬停 / 展开"
          note="原生 details/summary；Esc 与点外部关闭后焦点都回 summary（AC-11）"
          bodyClassName="fw-spec__body--column"
        >
          <div className="fw-sidebar-demo w-56">
            <SidebarAccountMenu
              displayName="周敏"
              roleText="商家管理员"
              onProfile={() => undefined}
              onLogout={() => undefined}
            />
          </div>
          <div className="fw-sidebar-demo w-56">
            <SidebarAccountMenu
              displayName="周敏"
              roleText="商家管理员"
              summaryClassName="is-hover"
              onProfile={() => undefined}
              onLogout={() => undefined}
            />
          </div>
          <div className="fw-sidebar-demo fw-account-demo--open w-56">
            <SidebarAccountMenu
              displayName="周敏"
              roleText="商家管理员"
              defaultOpen
              onProfile={() => undefined}
              onLogout={() => undefined}
            />
          </div>
        </Specimen>
        <Specimen
          label="C24 头像 · 图片 / 占位 / 长名截断"
          note="无头像时用占位图标；超长昵称单行省略，不撑破侧栏"
          bodyClassName="fw-spec__body--column"
        >
          <span className="flex items-center gap-3">
            <span className="fw-avatar">周</span>
            <span className="fw-avatar">陈</span>
          </span>
          <div className="fw-sidebar-demo w-56">
            <SidebarAccountMenu
              displayName="周敏敏敏敏敏敏敏敏敏敏敏敏敏敏敏"
              roleText="商家管理员"
              onProfile={() => undefined}
              onLogout={() => undefined}
            />
          </div>
        </Specimen>
        <Specimen
          label="C02 顶栏 · 触发器 / 铃铛 / 待我处理"
          note="真实 Header；触发器可访问名仍是 Toggle Sidebar，header 仍是 sidebar-inset 直接子元素"
          bodyClassName="fw-spec__body--column"
        >
          <SidebarProvider className="fw-sidebar-demo" defaultOpen>
            <Header className="w-full border-b">
              <div className="ml-auto flex items-center gap-2">
                <Button variant="ghost" size="icon" aria-label="通知，2 条未读">
                  <Bell aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="sm">
                  <ClipboardCheck aria-hidden="true" />
                  <span>待我处理 3</span>
                </Button>
              </div>
            </Header>
          </SidebarProvider>
        </Specimen>
        <Specimen
          label="C04 返回行 / C06 分区标题"
          note="返回行复用 ghost 按钮；分区标题文楷 Medium 16px"
          bodyClassName="fw-spec__body--column"
        >
          <Button variant="ghost" size="sm">
            <ArrowLeft aria-hidden="true" />
            返回队列
          </Button>
          <h3 className="fw-section-title">检查项</h3>
          <h3 className="fw-section-title">巡检聊天</h3>
        </Specimen>
      </SpecimenGrid>
      <SpecimenGrid className="fw-spec-grid--one">
        <Specimen
          label="C03 页头 · 单排 标题 / 筛选 / 主操作"
          note="保留 .fw-page-heading 与其中的 h1（D-12）；窄屏自动换行"
          bodyClassName="fw-spec__body--column"
        >
          <PageHeader
            title="门店日程安排"
            description="按门店查看与批量应用日程方案"
            filters={
              <Button variant="outline" size="sm">
                全部门店
              </Button>
            }
            actions={
              <>
                <Button variant="outline" size="sm">
                  <RotateCcw aria-hidden="true" />
                  刷新门店
                </Button>
                <Button size="sm">
                  应用方案
                  <ArrowRight aria-hidden="true" />
                </Button>
              </>
            }
          />
        </Specimen>
        <Specimen
          label="C05 内容外壳 · 工作区限宽"
          note="整个工作区限宽 1680 居中（D-15）；1440 与 1024 档不体现，≥1920 生效，由 task-review wideLayout 断言覆盖"
        >
          <span className="text-sm text-muted-foreground">
            max-width: var(--fw-web-workspace-max) = 105rem = 1680px
          </span>
        </Specimen>
      </SpecimenGrid>
    </GallerySection>
  );
}
