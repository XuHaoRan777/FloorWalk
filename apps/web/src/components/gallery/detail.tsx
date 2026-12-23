import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ChatMessage } from '@/components/console/chat-message';
import { EvidenceImage } from '@/components/console/evidence-image';
import { InlineExpand } from '@/components/console/inline-expand';
import { Lightbox } from '@/components/console/lightbox';
import { NotificationRow } from '@/components/console/notification-row';
import { ReviewItemCard } from '@/components/console/review-item-card';
import { chatFixtures, makeItem, photoPlaceholder } from './fixtures';
import { GallerySection, Specimen, SpecimenGrid } from './kit';

const photos = [
  {
    id: 'photo-1',
    url: photoPlaceholder,
    alt: '检查项现场照片',
    uploadedByName: '陈立',
    index: 1,
    total: 2,
  },
  {
    id: 'photo-2',
    url: photoPlaceholder,
    alt: '检查项现场照片',
    uploadedByName: '陈立',
    index: 2,
    total: 2,
  },
];

export function DetailSection() {
  const [reworkOpen, setReworkOpen] = useState(true);
  const [reason, setReason] = useState('温度标签看不清，请重拍。');
  const [expandOpen, setExpandOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activePhoto, setActivePhoto] = useState('photo-1');
  const expandTrigger = useRef<HTMLButtonElement>(null);
  const photoTrigger = useRef<HTMLButtonElement>(null);
  return (
    <GallerySection
      id="detail"
      title="首片组件 · 详情侧"
      description="审核项卡、照片证据、行内展开、Tooltip、通知 Sheet、聊天气泡与照片放大浮层。"
    >
      <SpecimenGrid className="fw-spec-grid--two">
        <Specimen
          label="C43 审核项卡 · 待判定（可判定）"
          note="article / h3 / aria-label「{标题}判定」不动"
          bodyClassName="fw-spec__body--column"
        >
          <ReviewItemCard
            item={makeItem(2, '冷柜温度', { critical: true })}
            canReview
            canDecide
            busy={false}
            reworkAllowed
            reworkOpen={false}
            reworkReason=""
            onReworkReasonChange={() => undefined}
            onOpenRework={() => undefined}
            onCancelRework={() => undefined}
            onDecide={() => undefined}
            evidenceSrc={photoPlaceholder}
          />
        </Specimen>
        <Specimen
          label="C43 审核项卡 · 缺照片（判定禁用）"
          note="未上传时三个判定按钮禁用，并说明原因"
          bodyClassName="fw-spec__body--column"
        >
          <ReviewItemCard
            item={makeItem(3, '食品效期', {
              uploadedAt: null,
              uploadedByName: null,
              evidence: [],
              aiReason: null,
              selfAssessment: null,
            })}
            canReview
            canDecide={false}
            busy={false}
            reworkAllowed
            reworkOpen={false}
            reworkReason=""
            onReworkReasonChange={() => undefined}
            onOpenRework={() => undefined}
            onCancelRework={() => undefined}
            onDecide={() => undefined}
            evidenceSrc={photoPlaceholder}
          />
        </Specimen>
        <Specimen
          label="C43 审核项卡 · 打回理由展开中（已填 / 空）"
          note="行内理由表单；理由为空时「确认打回」禁用，下方第二格演示空理由"
          bodyClassName="fw-spec__body--column"
        >
          <ReviewItemCard
            item={makeItem(2, '冷柜温度')}
            canReview
            canDecide
            busy={false}
            reworkAllowed
            reworkOpen={reworkOpen}
            reworkReason={reason}
            onReworkReasonChange={setReason}
            onOpenRework={() => setReworkOpen(true)}
            onCancelRework={() => setReworkOpen(false)}
            onDecide={() => setReworkOpen(false)}
            evidenceSrc={photoPlaceholder}
          />
          {!reworkOpen ? (
            <Button variant="outline" size="sm" onClick={() => setReworkOpen(true)}>
              展开打回理由
            </Button>
          ) : null}
          <ReviewItemCard
            item={makeItem(4, '收银台整洁')}
            canReview
            canDecide
            busy={false}
            reworkAllowed
            reworkOpen
            reworkReason=""
            onReworkReasonChange={() => undefined}
            onOpenRework={() => undefined}
            onCancelRework={() => undefined}
            onDecide={() => undefined}
            evidenceSrc={photoPlaceholder}
          />
        </Specimen>
        <Specimen
          label="C44 照片证据 · 正常 / 加载中 / 失败重取"
          note="alt 保持「检查项现场照片」；失败可原位重取"
        >
          <span className="fw-evidence-demo">
            <EvidenceImage evidence={{ id: 'evidence-1' }} src={photoPlaceholder} />
          </span>
          <span className="fw-evidence-demo">
            <EvidenceImage evidence={{ id: 'evidence-loading' }} pending />
          </span>
          <span className="fw-evidence-demo">
            <EvidenceImage
              evidence={{ id: 'evidence-broken' }}
              src="data:image/svg+xml;utf8,broken"
            />
          </span>
        </Specimen>
        <Specimen
          label="C40 行内展开（打回理由）/ C42 Tooltip"
          note="打回理由块已改用 InlineExpand；展开焦点进理由输入框，取消或 Esc 回「打回」触发器"
          bodyClassName="fw-spec__body--column"
        >
          <span className="flex flex-wrap items-center gap-2">
            <Button
              ref={expandTrigger}
              variant="outline"
              size="sm"
              onClick={() => setExpandOpen((value) => !value)}
            >
              {expandOpen ? '收起理由' : '打回'}
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm">
                  为什么禁用
                </Button>
              </TooltipTrigger>
              <TooltipContent>未上传，上传后可判定</TooltipContent>
            </Tooltip>
          </span>
          <InlineExpand
            open={expandOpen}
            label="填写打回原因"
            triggerRef={expandTrigger}
            onCancel={() => setExpandOpen(false)}
          >
            <div className="space-y-2">
              <label className="grid gap-1.5 text-sm font-medium">
                打回理由
                <textarea rows={3} className="fw-input" defaultValue="温度标签看不清，请重拍。" />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button size="sm">确认打回</Button>
                <Button variant="ghost" size="sm" onClick={() => setExpandOpen(false)}>
                  取消
                </Button>
              </div>
            </div>
          </InlineExpand>
        </Specimen>
        <Specimen
          label="C38 通知 Sheet / 照片放大浮层"
          note="Sheet 焦点行为不动；放大浮层 Esc 后焦点回原缩略图（D-21）"
          bodyClassName="fw-spec__body--column"
        >
          <span className="flex flex-wrap items-center gap-2">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm">
                  打开通知
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>通知</SheetTitle>
                  <SheetDescription>最近 20 条通知</SheetDescription>
                </SheetHeader>
                <ul className="divide-y divide-border px-2">
                  {[
                    {
                      id: 'n-1',
                      readAt: null,
                      createdAt: '2026-12-01T09:35:00.000Z',
                      title: '检查项被打回',
                      description: '云畔咖啡 · 湖滨店 · 冷柜温度',
                    },
                    {
                      id: 'n-2',
                      readAt: null,
                      createdAt: '2026-12-01T09:12:00.000Z',
                      title: '巡检单已判定',
                      description: '云畔咖啡 · 城西店 · 88 分',
                    },
                    {
                      id: 'n-3',
                      readAt: '2026-12-01T08:40:00.000Z',
                      createdAt: '2026-12-01T08:05:00.000Z',
                      title: '巡检单已改判',
                      description: '云畔咖啡 · 火车东站店 · 不合格',
                    },
                  ].map((item) => (
                    <NotificationRow
                      key={item.id}
                      notification={{ readAt: item.readAt, createdAt: item.createdAt }}
                      title={item.title}
                      description={item.description}
                      busy={false}
                      onOpen={() => undefined}
                    />
                  ))}
                </ul>
              </SheetContent>
            </Sheet>
            <Button
              ref={photoTrigger}
              variant="outline"
              size="sm"
              onClick={() => setLightboxOpen(true)}
            >
              放大照片
            </Button>
          </span>
        </Specimen>
      </SpecimenGrid>
      <SpecimenGrid className="fw-spec-grid--one">
        <Specimen
          label="C45 聊天气泡 · 店长 / 管理员 / 发送中 / 失败重试"
          note="可见文字与可访问名称不动；发送中降低不透明度，失败保留内容"
          bodyClassName="fw-spec__body--column"
        >
          <ol aria-label="对照页聊天样例" className="fw-chat-demo">
            {chatFixtures.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                onImageError={() => undefined}
              />
            ))}
            <ChatMessage
              message={{ ...chatFixtures[0], id: 'msg-pending', body: '正在发送的消息…' }}
              onImageError={() => undefined}
              pending
            />
            <ChatMessage
              message={{ ...chatFixtures[0], id: 'msg-failed', body: '发送失败的消息。' }}
              onImageError={() => undefined}
              failed
              onRetry={() => undefined}
            />
          </ol>
        </Specimen>
      </SpecimenGrid>
      <Lightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        photos={photos}
        activeId={activePhoto}
        onActiveChange={setActivePhoto}
        returnFocusRef={photoTrigger}
      />
    </GallerySection>
  );
}
