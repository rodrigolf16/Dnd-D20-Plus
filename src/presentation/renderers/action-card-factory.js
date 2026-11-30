export function createActionCard({
  icon = '✦',
  typeLabel,
  title,
  description,
  meta,
  featured = false,
  exhausted = false,
  dualIcon = false,
  onClick,
  onDelete = null,
  tooltip = ''
}) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = `action-card${featured ? ' featured' : ''}${exhausted ? ' exhausted' : ''}`;
  if (tooltip) card.title = tooltip;
  card.innerHTML = `<span class="action-icon${dualIcon ? ' dual' : ''}" aria-hidden="true"></span><span class="action-type"></span><b></b><small></small><span class="action-meta"><span></span><i aria-hidden="true">↗</i></span>`;
  card.querySelector('.action-icon').textContent = icon;
  card.querySelector('.action-type').textContent = typeLabel;
  card.querySelector('b').textContent = title;
  card.querySelector('small').textContent = description;
  card.querySelector('.action-meta span').textContent = meta;
  card.addEventListener('click', onClick);

  if (!onDelete) return card;

  const wrap = document.createElement('div');
  wrap.className = 'action-card-wrap';
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'card-delete-btn';
  del.textContent = '×';
  del.title = `Eliminar «${title}»`;
  del.setAttribute('aria-label', `Eliminar acción personalizada ${title}`);
  del.addEventListener('click', e => {
    e.stopPropagation();
    onDelete();
  });
  wrap.append(card, del);
  return wrap;
}
