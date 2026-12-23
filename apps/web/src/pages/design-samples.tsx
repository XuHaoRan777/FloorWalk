import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DensitySection,
  PaletteSection,
  TypeSection,
} from '@/components/gallery/foundations';
import { ShellSection } from '@/components/gallery/shell';
import { StatesSection } from '@/components/gallery/states';
import { ReviewSection } from '@/components/gallery/review';
import { DetailSection } from '@/components/gallery/detail';
import '../styles/design-samples.css';

const sections = [
  { id: 'palette', label: '色板' },
  { id: 'type', label: '字体' },
  { id: 'density', label: '桌面密度' },
  { id: 'shell', label: '骨架组件' },
  { id: 'states', label: '通用状态' },
  { id: 'review', label: '首片·队列侧' },
  { id: 'detail', label: '首片·详情侧' },
];

export function DesignSamplesPage() {
  return (
    <main className="fw-web-next fw-gallery">
      <div className="fw-gallery__inner">
        <div className="fw-page-heading">
          <div>
            <p className="fw-page-eyebrow">Web 组件对照页 · 视觉步骤五</p>
            <h1>审核队列</h1>
            <p>
              首片用到的共享组件在此逐状态对照，数据为页内静态；页面还原在后续单元。
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/console">
              <ArrowLeft aria-hidden="true" />
              返回工作台
            </Link>
          </Button>
        </div>
        <nav className="fw-gallery__toc" aria-label="对照页分区">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.label}
            </a>
          ))}
        </nav>
        <PaletteSection />
        <TypeSection />
        <DensitySection />
        <ShellSection />
        <StatesSection />
        <ReviewSection />
        <DetailSection />
      </div>
    </main>
  );
}
