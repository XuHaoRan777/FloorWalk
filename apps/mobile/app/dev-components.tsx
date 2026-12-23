import { Redirect } from 'expo-router';
import { ArrowRight, FileText } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { MobileButton, MobileText } from '../components/mobile/manager-ui';
import { MobileStatusTag, type MobileStatus } from '../components/mobile/mobile-status-tag';
import { MobileBrandRow } from '../components/mobile/mobile-brand-row';
import { MobileTaskRow } from '../components/mobile/mobile-task-row';
import { MobileCompactTaskRow } from '../components/mobile/mobile-compact-task-row';
import { MobileProgressBar } from '../components/mobile/mobile-progress-bar';
import { MobileListRow } from '../components/mobile/mobile-list-row';
import { MobileEmptyState } from '../components/mobile/mobile-empty-state';
import { MobileLoadingState } from '../components/mobile/mobile-loading-state';
import { MobileErrorState } from '../components/mobile/mobile-error-state';
import { MobileBackRow } from '../components/mobile/mobile-back-row';
import { MobilePageHeading } from '../components/mobile/mobile-page-heading';
import { MobileTextLink } from '../components/mobile/mobile-text-link';
import { MobileTextInput } from '../components/mobile/mobile-text-field';
import { PrimaryButton } from '../components/mobile/primary-button';
import { AdminSelect } from '../components/mobile/admin/admin-fields';
import { MobileSwitch } from '../components/mobile/mobile-switch';
import { MobileCheckbox } from '../components/mobile/mobile-checkbox';
import { CaptureComponentSections } from '../components/mobile/dev-capture-components';
import { RecordsComponentSections } from '../components/mobile/dev-records-components';
import { ChatComponentSections } from '../components/mobile/dev-chat-components';
import { ProfileComponentSections } from '../components/mobile/dev-profile-components';
import tokens from '../mobile-tokens.json';

const statusStates: MobileStatus[] = [
  'completed',
  'in_progress',
  'rework',
  'overdue',
  'failed',
  'change',
  'submitted',
  'not_started',
  'passed',
  'pending',
];

// 首片帧 509:793 任务列表第 3-6 行（519:1148/1180/1212/1244），文字与状态照抄，覆盖四种 plain 胶囊。
const taskRows: { time: string; title: string; description: string; status: MobileStatus }[] = [
  { time: '11:30', title: '午间运营巡检', description: '午间运营 · 100 分', status: 'completed' },
  { time: '13:00', title: '客区清洁巡检', description: '环境卫生 · 湿滑地面需复查', status: 'overdue' },
  { time: '14:30', title: '下午冷柜巡检', description: '冷柜陈列 · 共需 2 张照片', status: 'in_progress' },
  { time: '16:30', title: '备货巡检', description: '仓储与备货', status: 'not_started' },
];
// 首片帧 509:793 的四个汇总标签实例 509:834/838/843/848（默认变体、带图标与计数）。
const frameSummaryTags: { status: MobileStatus; label: string }[] = [
  { status: 'completed', label: '已完成 3' },
  { status: 'in_progress', label: '进行中 1' },
  { status: 'overdue', label: '逾期 1' },
  { status: 'not_started', label: '未开始 2' },
];
// 稿 173:4「进度条 / 混合七项」的七段配色顺序。
const progressColors = [
  tokens.mobile.success,
  tokens.mobile.success,
  tokens.mobile.success,
  tokens.mobile.danger,
  tokens.mobile.primary,
  tokens.mobile.disabled,
  tokens.mobile.disabled,
];
// 对照页的样张时间锚在演示日（.visual/demo-day.md），与首片帧上的日期对得上。
const specimenTime = '2026-11-24T15:20:00+08:00';
const specimenZone = 'Asia/Shanghai';

function Section({
  id,
  title,
  layout = 'row',
  children,
}: {
  id: string;
  title: string;
  layout?: 'row' | 'column';
  children: React.ReactNode;
}) {
  return (
    <View testID={`gallery-${id}`} style={{ gap: 8, paddingVertical: 12 }}>
      <MobileText role="fixed" size="sm" tone="muted">
        {title}
      </MobileText>
      <View
        style={
          layout === 'column'
            ? { alignItems: 'stretch', gap: 8 }
            : { alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
        }
      >
        {children}
      </View>
    </View>
  );
}

// 开发专用组件对照页：只在 __DEV__ 下可达，不进生产导航。
export default function ComponentGallery() {
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ScrollView
      testID="component-gallery"
      style={{ backgroundColor: tokens.mobile.background }}
      contentContainerStyle={{ padding: 16, gap: 4 }}
    >
      <MobileText role="title" size="xl">
        组件对照
      </MobileText>
      <Section id="button" title="按钮 · Figma Button 25:18" layout="column">
        <MobileText role="fixed" size="sm" tone="muted">MobileButton</MobileText>
        <View style={{ alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: 8, maxWidth: 350 }}>
          <MobileButton onPress={() => {}}>继续巡检</MobileButton>
          <MobileButton onPress={() => {}} previewPressed>继续巡检</MobileButton>
          <MobileButton loading onPress={() => {}}>正在提交</MobileButton>
          <MobileButton onPress={() => {}} variant="secondary">稍后处理</MobileButton>
          <MobileButton onPress={() => {}} variant="secondary" previewPressed>稍后处理</MobileButton>
          <MobileButton onPress={() => {}} variant="danger">判不合格</MobileButton>
          <MobileButton onPress={() => {}} variant="danger" previewPressed>判不合格</MobileButton>
          <MobileButton disabled onPress={() => {}}>暂不可提交</MobileButton>
        </View>
        <MobileText role="fixed" size="sm" tone="muted">PrimaryButton</MobileText>
        <View style={{ alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: 8, maxWidth: 350 }}>
          <PrimaryButton onPress={() => {}}>继续巡检</PrimaryButton>
          <PrimaryButton onPress={() => {}} previewPressed>继续巡检</PrimaryButton>
          <PrimaryButton loading onPress={() => {}}>正在提交</PrimaryButton>
          <PrimaryButton onPress={() => {}} variant="secondary">稍后处理</PrimaryButton>
          <PrimaryButton onPress={() => {}} variant="secondary" previewPressed>稍后处理</PrimaryButton>
          <PrimaryButton onPress={() => {}} variant="danger">判不合格</PrimaryButton>
          <PrimaryButton onPress={() => {}} variant="danger" previewPressed>判不合格</PrimaryButton>
          <PrimaryButton disabled onPress={() => {}}>暂不可提交</PrimaryButton>
        </View>
      </Section>
      <Section id="text-link" title="文字链接 · Figma 188:2">
        <MobileTextLink contained showArrow previewState="default">查看排班</MobileTextLink>
        <MobileTextLink contained showArrow previewState="pressed">查看排班</MobileTextLink>
        <MobileTextLink contained showArrow previewState="focused">查看排班</MobileTextLink>
        <MobileTextLink contained showArrow previewState="disabled">查看排班</MobileTextLink>
      </Section>
      <Section id="back-row" title="返回行 · Figma 173:12">
        <MobileBackRow accessibilityLabel="返回今日待巡" label="返回今日待巡" onPress={() => {}} />
        <MobileBackRow accessibilityLabel="返回今日待巡" label="返回今日待巡" onPress={() => {}} previewState="pressed" />
        <MobileBackRow accessibilityLabel="返回今日待巡" label="返回今日待巡" onPress={() => {}} previewState="focused" />
      </Section>
      <Section id="page-heading" title="页面标题区 · Figma 208:3" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobilePageHeading title="今日门店" />
        </View>
        <View style={{ maxWidth: 350 }}>
          <MobilePageHeading title="今日门店" subtitle="巡检完成与异常情况" />
        </View>
        <View style={{ maxWidth: 350 }}>
          <MobilePageHeading
            title="公共组件"
            subtitle="柑橘现场版式 · antd 5 配色"
            summary="03 / 07"
          />
        </View>
      </Section>
      <Section id="input-field" title="输入框 · Figma 234:4" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobileTextInput accessibilityLabel="登录名" value="" onChangeText={() => {}} placeholder="邮箱或手机号" />
          <MobileTextInput accessibilityLabel="登录名" value="" onChangeText={() => {}} placeholder="邮箱或手机号" previewState="focused" />
          <MobileTextInput accessibilityLabel="登录名" value="zhou.yuqing" onChangeText={() => {}} />
          <MobileTextInput accessibilityLabel="登录名" value="" onChangeText={() => {}} placeholder="邮箱或手机号" error="请输入有效的登录名" />
          <MobileTextInput accessibilityLabel="登录名" value="" onChangeText={() => {}} placeholder="邮箱或手机号" previewState="disabled" />
        </View>
      </Section>
      <Section id="selector" title="选择器 · Figma 251:22" layout="column">
        <View style={{ gap: tokens.space.md, maxWidth: 350 }}>
          <AdminSelect
            label="选择商家"
            value=""
            onChange={() => {}}
            options={[{ value: 'site-1', label: '桐福路店' }]}
          />
          <AdminSelect
            label="商家"
            value="site-1"
            onChange={() => {}}
            options={[{ value: 'site-1', label: '桐福路店' }]}
          />
          <AdminSelect
            label="商家"
            value=""
            error="未找到匹配门店"
            onChange={() => {}}
            options={[{ value: 'site-1', label: '桐福路店' }]}
          />
          <AdminSelect
            label="商家"
            value=""
            disabled
            onChange={() => {}}
            options={[{ value: 'site-1', label: '桐福路店' }]}
          />
        </View>
      </Section>
      <Section id="switch" title="开关 · Figma 255:14" layout="column">
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            maxWidth: 350,
          }}
        >
          <MobileSwitch label="关闭" value={false} onChange={() => {}} previewState="off" />
          <MobileSwitch label="开启" value={false} onChange={() => {}} previewState="on" />
          <MobileSwitch label="关闭且禁用" value={false} onChange={() => {}} previewState="disabled-off" />
          <MobileSwitch label="开启且禁用" value={false} onChange={() => {}} previewState="disabled-on" />
        </View>
        <View style={{ alignItems: 'flex-start', maxWidth: 350 }}>
          <MobileSwitch label="聚焦" value={false} onChange={() => {}} previewState="focused" />
        </View>
      </Section>
      <Section id="checkbox" title="复选框 · Figma 247:18" layout="column">
        <View style={{ alignItems: 'flex-start', gap: tokens.space.sm, maxWidth: 350 }}>
          <MobileCheckbox label="管理账号" value={false} onChange={() => {}} previewState="unchecked" />
          <MobileCheckbox label="管理账号" value={false} onChange={() => {}} previewState="checked" />
          <MobileCheckbox label="管理账号" value={false} onChange={() => {}} previewState="indeterminate" />
          <MobileCheckbox label="管理账号" value={false} onChange={() => {}} previewState="disabled" />
        </View>
      </Section>
      <Section id="status-tag" title="状态标签 · 首片实例 509:834/838/843/848">
        {frameSummaryTags.map((t) => (
          <MobileStatusTag key={t.status} status={t.status} label={t.label} />
        ))}
      </Section>
      <Section id="status-tag-library" title="状态标签 · 组件库 170:10">
        {statusStates.map((status) => (
          <MobileStatusTag key={status} status={status} />
        ))}
      </Section>
      <Section id="brand-row-manager" title="品牌行 · 店长 · Figma 509:794" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobileBrandRow
            role="manager"
            siteName="梧桐路店"
            managerName="陈晓宁"
            timestamp={specimenTime}
            timezone={specimenZone}
          />
        </View>
      </Section>
      <Section id="brand-row-admin" title="品牌行 · 管理员 · Figma 205:2" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobileBrandRow
            role="admin"
            organizationName="青禾便利"
            timestamp={specimenTime}
            timezone={specimenZone}
          />
        </View>
      </Section>
      <Section id="task-row" title="任务行 · 首片实例 519:1148-1244" layout="column">
        <View style={{ maxWidth: 350 }}>
          {taskRows.map((row, index) => (
            <MobileTaskRow
              key={row.time}
              first={index === 0}
              time={row.time}
              title={row.title}
              description={row.description}
              status={row.status}
              onPress={() => {}}
            />
          ))}
        </View>
      </Section>
      <CaptureComponentSections Section={Section} />
      <RecordsComponentSections Section={Section} />
      <ChatComponentSections Section={Section} />
      <ProfileComponentSections Section={Section} />
      <Section id="error-state" title="读取失败 · Figma 254:6" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobileErrorState
            title="门店数据加载失败"
            description="请重试，当前列表内容仍保留"
            onRetry={() => {}}
          />
        </View>
      </Section>
      <Section id="loading-inline" title="加载状态 · 局部 · Figma 253:5" layout="column">
        <MobileLoadingState variant="inline" />
      </Section>
      <Section id="loading-skeleton" title="加载状态 · 列表骨架 · Figma 253:9" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobileLoadingState variant="skeleton" />
        </View>
      </Section>
      <Section id="empty-state" title="空状态 · 首片实例 510:625" layout="column">
        <View
          style={{
            maxWidth: 350,
            backgroundColor: tokens.mobile.surface,
            borderColor: tokens.mobile.border,
            borderRadius: tokens.mobileRadius.card,
            borderWidth: 1,
          }}
        >
          <MobileEmptyState
            icon={<FileText size={20} color={tokens.mobile.primaryText} />}
            title="今天没有巡检任务。"
            description="今日暂未安排巡检，可查看历史记录。"
          />
        </View>
      </Section>
      <Section id="entry-row" title="入口行 · 首片实例 509:901" layout="column">
        <View style={{ maxWidth: 318 }}>
          <MobileListRow
            variant="entry"
            title="巡检沟通 · 3 条"
            trailing={<ArrowRight size={20} color={tokens.mobile.foreground} />}
            onPress={() => {}}
          />
        </View>
      </Section>
      <Section id="compact-task-row" title="紧凑任务行 · Figma 559:20" layout="column">
        <View style={{ maxWidth: 318 }}>
          <MobileCompactTaskRow
            time="07:30–08:00"
            title="开店检查"
            description="开店与安全巡查"
            status="submitted"
            onPress={() => {}}
          />
        </View>
      </Section>
      <Section id="progress-bar" title="进度条 · 首片实例 509:853" layout="column">
        <View style={{ maxWidth: 350 }}>
          <MobileProgressBar colors={progressColors} />
        </View>
      </Section>
    </ScrollView>
  );
}
