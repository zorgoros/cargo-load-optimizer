// The words a reader may not know, each explained in one or two plain sentences: shown as a tooltip beside the word in the
// panels, and all together in the "Words used here" box. One list per language. Persian isolates Latin runs (LRI…PDI).
import type { Language } from './translations';

export type TermId =
  | 'bogie' | 'axleLoad' | 'cg' | 'payload' | 'gauge' | 'dunnage' | 'clearance' | 'iso' | 'highCube' | 'fclLcl' | 'pallets' | 'fibc';

type Glossary = { title: string; intro: string; more: string; items: Record<TermId, { name: string; text: string }> };

const L = '⁦';
const P = '⁩';

export const TERMS: Record<Language, Glossary> = {
  en: {
    title: 'Words used here',
    intro: 'Tap or hover a dotted word to see what it means.',
    more: 'What does this mean?',
    items: {
      bogie: { name: 'Bogie', text: 'The wheel frame under each end of a rail wagon. A 4-axle wagon rests on two bogies, front and rear, with two axles each.' },
      axleLoad: { name: 'Axle load distribution', text: 'How the cargo weight splits between the front and the rear bogie. Close to 50:50 is best; a large difference can overload one end.' },
      cg: { name: 'Centre of gravity (CG)', text: 'The point where the weight of the whole load balances. Its offset from the vehicle centre, along the length (longitudinal) and across it (lateral), shows how unevenly the load sits.' },
      payload: { name: 'Payload', text: 'The most cargo weight the vehicle may carry, without its own (tare) weight.' },
      gauge: { name: 'Loading gauge', text: 'The outline, in height and width, that a loaded wagon must stay inside to pass bridges, tunnels and platforms. Over-height loading lets cargo rise above the wall, up to this limit.' },
      dunnage: { name: 'Dunnage and void space', text: 'Void space is the empty room between the load and the walls. Dunnage is what fills it, such as timber, fillers or airbags, so the load cannot shift.' },
      clearance: { name: 'Wall clearance', text: 'A gap kept on purpose between the load and the walls, for handling, bracing or air.' },
      iso: { name: 'ISO container', text: 'A container built to the sizes of the standard ISO 668: 20 or 40 ft long and 8 ft wide. ISO is the International Organization for Standardization.' },
      highCube: { name: 'High cube (HC)', text: 'A container 9 ft 6 in tall, one foot taller than the standard 8 ft 6 in, for tall pallets and light, bulky cargo.' },
      fclLcl: { name: 'FCL and LCL', text: 'FCL (full container load): one shipper’s cargo fills the container. LCL (less than container load): the cargo of several shippers shares one container.' },
      pallets: { name: 'Euro pallet and ISO pallet', text: 'Standard pallets: the Euro pallet (EUR, EPAL) is 1200 × 800 mm; the industrial ISO pallet is 1200 × 1000 mm.' },
      fibc: { name: 'Big bag (FIBC)', text: 'FIBC stands for flexible intermediate bulk container: a woven bag with lifting loops that carries about 1 t of powder or granules.' },
    },
  },
  fa: {
    title: 'معنی واژه‌ها',
    intro: 'روی هر واژه نقطه‌چین بزنید یا نشانگر را رویش ببرید تا معنی‌اش را ببینید.',
    more: 'یعنی چه؟',
    items: {
      bogie: { name: 'بوژی', text: `قاب چرخ‌ها زیر هر سر واگن. واگن ${L}4${P} محوره روی دو بوژی جلو و عقب می‌نشیند و هر بوژی دو محور دارد.` },
      axleLoad: { name: 'توزیع بار روی محورها', text: `اینکه وزن بار چطور بین بوژی جلو و عقب تقسیم می‌شود. نزدیک ${L}50:50${P} بهتر است؛ اختلاف زیاد یک سر واگن را بیش از حد بار می‌کند.` },
      cg: { name: `مرکز ثقل (${L}CG${P})`, text: 'نقطه‌ای که وزن کل بار در آن تعادل دارد. فاصله‌اش از مرکز وسیله، در طول (طولی) و در عرض (عرضی)، نشان می‌دهد بار چقدر نامتوازن چیده شده.' },
      payload: { name: 'ظرفیت بار (پی‌لود)', text: 'بیشترین وزن باری که وسیله مجاز است حمل کند، بدون وزن خود وسیله (وزن خالی).' },
      gauge: { name: 'گاباری (حد بارگیری)', text: 'حد ارتفاع و عرضی که واگن بارشده باید داخل آن بماند تا از پل، تونل و سکو رد شود. بارگیری بیش از ارتفاع دیواره یعنی بار تا همین حد از دیواره بالاتر برود.' },
      dunnage: { name: 'فضای خالی و دانیج', text: 'فضای خالی، جای خالی بین بار و دیواره‌هاست. دانیج چیزی است که آن را پر می‌کند، مثل چوب، پرکننده یا کیسه هوا، تا بار جابه‌جا نشود.' },
      clearance: { name: 'فاصله از دیواره', text: 'فاصله‌ای که عمداً بین بار و دیواره‌ها نگه داشته می‌شود، برای جابه‌جایی، مهار بار یا جریان هوا.' },
      iso: { name: `کانتینر ${L}ISO${P}`, text: `کانتینری با اندازه‌های استاندارد ${L}ISO 668${P}: طول ${L}20${P} یا ${L}40${P} فوت و عرض ${L}8${P} فوت. ${L}ISO${P} سازمان بین‌المللی استانداردسازی است.` },
      highCube: { name: `های‌کیوب (${L}HC${P})`, text: `کانتینری با ارتفاع ${L}9 ft 6 in${P}، یک فوت بلندتر از کانتینر معمولی ${L}8 ft 6 in${P}، برای پالت‌های بلند و بار سبک و حجیم.` },
      fclLcl: { name: `${L}FCL${P} و ${L}LCL${P}`, text: `${L}FCL${P} (بار کامل کانتینر): بار یک فرستنده کل کانتینر را پر می‌کند. ${L}LCL${P} (بار کمتر از کانتینر): بار چند فرستنده در یک کانتینر کنار هم می‌رود.` },
      pallets: { name: `یورو پالت و پالت ${L}ISO${P}`, text: `پالت‌های استاندارد: یورو پالت (${L}EUR, EPAL${P}) ${L}1200 × 800${P} میلی‌متر است و پالت صنعتی ${L}ISO${P} ${L}1200 × 1000${P} میلی‌متر.` },
      fibc: { name: `جامبوبگ (${L}FIBC${P})`, text: `${L}FIBC${P} یعنی ظرف انعطاف‌پذیر فله: کیسه بافته‌شده با بند برای بلند کردن، که حدود ${L}1${P} تن پودر یا دانه حمل می‌کند.` },
    },
  },
};
