'use client';
/* Alan tanımlarını 6 sütunlu ızgarada çizer; her alanı türüne göre bileşene yönlendirir */
import { CoordsField } from './CoordsField';
import { CheckField, ColorField, IconField, LinesField, NumberField, SelectField, TextAreaField, TextField } from './fields';
import { ListField } from './ListField';
import { MarkdownField } from './MarkdownField';
import { ImageField, ImagesField } from './media-fields';
import type { FieldDef, Obj, Update } from './types';

export interface FieldProps { f: FieldDef; obj: Obj; update: Update }

export function FieldGrid({ defs, obj, update }: { defs: FieldDef[]; obj: Obj; update: Update }) {
  return (
    <div className="fgrid">
      {defs.map((f, i) => (f.show && !f.show(obj) ? null : <Field key={f.k || `${f.t}-${i}`} f={f} obj={obj} update={update} />))}
    </div>
  );
}

function Field(p: FieldProps) {
  const { f } = p;
  const cls = 'fld' + (f.w ? ' w' + f.w : '') + (f.t === 'sep' ? ' sep' : '');
  return <div className={cls}><FieldBody {...p} /></div>;
}

function FieldBody(p: FieldProps) {
  switch (p.f.t || 'text') {
    case 'sep': return <><h4>{p.f.l}</h4>{p.f.h && <div className="hint">{p.f.h}</div>}</>;
    case 'number': case 'money': return <NumberField {...p} />;
    case 'textarea': case 'inline': return <TextAreaField {...p} />;
    case 'md': return <MarkdownField {...p} />;
    case 'lines': return <LinesField {...p} />;
    case 'select': return <SelectField {...p} />;
    case 'check': return <CheckField {...p} />;
    case 'color': return <ColorField {...p} />;
    case 'icon': return <IconField {...p} />;
    case 'image': return <ImageField {...p} />;
    case 'images': return <ImagesField {...p} />;
    case 'coords': return <CoordsField {...p} />;
    case 'list': return <ListField {...p} />;
    case 'custom': return <>{p.f.render?.(p.obj, p.update)}</>;
    default: return <TextField {...p} />;
  }
}
