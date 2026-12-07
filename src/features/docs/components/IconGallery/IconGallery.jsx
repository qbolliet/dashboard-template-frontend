'use client';

// Importation des modules
import { useEffect, useRef, useState } from 'react';
import * as icons from '@/components/icons';
import CheckIcon from '@/components/icons/CheckIcon/CheckIcon';
import { copyToClipboard } from '@/utils/clipboard/copyToClipboard';
import { interpolate } from '@/utils/i18n/interpolate';
import { useDocsLocale } from '../../providers/DocsLocaleProvider';
import { CtrlRadio } from '../PlaygroundControls/PlaygroundControls';
import './IconGallery.scss';

// =================================================================
// ICON GALLERY — toutes les icônes du dépôt, copiables au clic
// =================================================================
// Primitive MDX de la page Composants « Icônes » (§7 de DOCS_REFONTE_ARCHITECTURE.md).
// La liste n'est pas écrite : elle vient du baril src/components/icons, une icône ajoutée
// y apparaît donc sans que personne y pense.
//
// La barre de couleur démontre l'héritage de `currentColor` : elle ne passe rien aux
// icônes, elle change la propriété CSS `color` de la grille.
//
// Composant client : état de la couleur et de la confirmation de copie, presse-papiers.

// Teintes proposées, dans l'ordre. Leur couleur est posée en SCSS, par classe modificatrice.
const TONES = ['text', 'primary', 'success', 'warning', 'error'];

const ICONS = Object.entries(icons).sort(([a], [b]) => a.localeCompare(b));

/**
 * Writes the import statement of one icon.
 *
 * @param {string} name - Export name of the icon.
 * @returns {string} The line to paste.
 */
const importOf = (name) => `import { ${name} } from '@/components/icons';`;

/**
 * Gallery of every icon, each copying its import statement on click.
 *
 * @returns {JSX.Element} The color picker and the icon grid.
 */
const IconGallery = () => {
    const { labels } = useDocsLocale();
    const text = labels.iconGallery;
    const [tone, setTone] = useState(TONES[0]);
    const [copied, setCopied] = useState(null);
    const timeoutRef = useRef(null);

    // Un démontage pendant la confirmation laisserait le minuteur écrire dans le vide.
    useEffect(() => () => clearTimeout(timeoutRef.current), []);

    const copy = (name) => {
        copyToClipboard(importOf(name));
        clearTimeout(timeoutRef.current);
        setCopied(name);
        timeoutRef.current = setTimeout(() => setCopied(null), 1600);
    };

    return (
        <section className="docs-icon-gallery" aria-label={text.label}>
            <CtrlRadio
                label={text.color}
                options={TONES.map((value) => ({ value, label: text.tones[value] }))}
                value={tone}
                onChange={setTone} />

            <ul className={`docs-icon-gallery__grid docs-icon-gallery__grid--${tone}`}>
                {ICONS.map(([name, Icon]) => (
                    <li key={name} className="docs-icon-gallery__cell">
                        <button
                            type="button"
                            className={`docs-icon-gallery__tile${copied === name ? ' docs-icon-gallery__tile--done' : ''}`}
                            onClick={() => copy(name)}
                            title={importOf(name)}
                            aria-label={interpolate(text.copy, { name })}>
                            <span className="docs-icon-gallery__glyph">
                                {copied === name ? <CheckIcon /> : <Icon />}
                            </span>
                            <span className="docs-icon-gallery__name">{name}</span>
                        </button>
                    </li>
                ))}
            </ul>

            {/* Annonce de la copie : le changement d'icône seul resterait muet. */}
            <p className="sr-only" aria-live="polite">
                {copied ? interpolate(text.copied, { name: copied }) : ''}
            </p>
        </section>
    );
};

export default IconGallery;
