import React, { useState } from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import externalIcon from '../../../assets/globalSearch/external-link.svg';
import expandIcon from '../../../assets/globalSearch/expand.svg';

const ResultList = styled.div`
  display: flex; flex-direction: column; gap: 20px; width: 100%; min-width: 0;
`;
const Card = styled.article`
  border: 1px solid #a8e2d1; background: white; padding: 18px 18px 28px;
  box-shadow: 3px 3px 5px rgba(0, 0, 0, .25); min-width: 0;
  color: #000; font: 400 18px/1.2 Lato, sans-serif;
  .card-title-row { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; min-width: 0; }
  .badge-label {
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    border: 2px solid #0c79cc; border-radius: 24px; padding: 8px 18px;
    color: #212121; font-weight: 700; line-height: 18px;
  }
  &[data-type='resource'] .badge-label { border-color: #008059; }
  &[data-type='about'] .badge-label { border-color: #8e6d25; }
  h3 { min-width: 0; margin: 0; font: 700 18px/22px Lato, sans-serif; letter-spacing: .36px; overflow-wrap: anywhere; }
  h3 a { color: #0c79cc; text-decoration: none; }
  h3 a:hover { text-decoration: underline; }
  .card-data { padding-left: 6px; display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .clinical-top { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .field { overflow-wrap: anywhere; }
  .field-label { font-weight: 700; color: #004187; margin-right: 8px; }
  .resource-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .description-row { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
  .description-row .field-label { flex-shrink: 0; margin-right: 0; }
  .description-toggle {
    min-width: 0; flex: 1; display: flex; gap: 8px; align-items: flex-start;
    border: none; background: none; padding: 0; color: inherit; font: inherit; text-align: left;
  }
  .description-copy { min-width: 0; flex: 1; }
  .description-toggle[aria-expanded='false'] .description-copy { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .description-toggle img { flex-shrink: 0; }
  .description-toggle[aria-expanded='true'] img { transform: rotate(180deg); }
  .description-toggle:focus-visible { outline: 2px solid #004187; outline-offset: 3px; }
  .about-copy { margin: 0 0 7px; overflow-wrap: anywhere; }
  .card-url { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; min-width: 0; max-width: 100%; color: #008059; text-decoration: underline; }
  .card-url span { overflow-wrap: anywhere; min-width: 0; }
  .card-url img { flex-shrink: 0; }
  strong { font-weight: 700; }
  .about-copy strong { color: #004187; }
`;

// API snippets may contain highlight markup; only explicit bold markers become React elements.
// Everything else is rendered as text from an inert template, never as executable HTML.
export const plainText = (value) => {
  if (value === null || value === undefined) return '';
  const text = Array.isArray(value) ? value.map(plainText).join(', ') : String(value);
  if (!/[<&]/.test(text)) return text;
  const template = document.createElement('template');
  template.innerHTML = text;
  template.content.querySelectorAll('script,style,iframe,object').forEach((element) => element.remove());
  return template.content.textContent || '';
};
const highlightedText = (value) => {
  let bold = false;
  let position = 0;
  return String(value || '').split(/(<\/?b>)/gi).map((part) => {
    position += part.length;
    if (/^<b>$/i.test(part)) { bold = true; return null; }
    if (/^<\/b>$/i.test(part)) { bold = false; return null; }
    const text = plainText(part);
    return bold ? <strong key={`highlight-${position}`}>{text}</strong> : text;
  });
};
const clinicalValues = (values, counts = false) => {
  if (values === null || values === undefined) return '';
  const records = Array.isArray(values) ? values : [values];
  return records.map((item) => {
    if (typeof item !== 'object' || item === null) return plainText(item);
    const label = plainText(item.n || item.k);
    return counts && Number.isFinite(item.v) && item.v >= 0 && label ? `${label} (${item.v.toLocaleString()})` : label;
  }).filter(Boolean).join(', ');
};
const internalLink = (value) => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/');
const displayDate = (value) => {
  if (value === null || value === undefined || value === '') return '';
  const text = plainText(value);
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  return iso ? `${iso[2]}/${iso[3]}/${iso[1]}` : text;
};
const Field = ({ label, value }) => (value !== '' && value !== undefined && value !== null ? (
  <div className="field">
<span className="field-label">{label}</span>
<span>{value}</span>
  </div>
) : null);
Field.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.node };
Field.defaultProps = { value: '' };

const CardUrl = ({ uri, link }) => {
  let href = internalLink(link);
  let external = false;
  if (typeof uri === 'string') {
    try {
      const parsed = new URL(uri);
      if (['http:', 'https:'].includes(parsed.protocol)) { href = parsed.href; external = true; }
    } catch (error) { /* Fall back to the internal detail page. */ }
  }
  const text = external ? href : `${window.location.origin}${href}`;
  const content = (
<>
<span>{text}</span>
<img src={externalIcon} alt="" aria-hidden="true" />
</>
);
  return external ? (
<a className="card-url" href={href} target="_blank" rel="noopener noreferrer">
{content}
<span className="visually-hidden"> (opens in a new tab)</span>
</a>
)
    : <Link className="card-url" to={href}>{content}</Link>;
};
CardUrl.propTypes = { uri: PropTypes.string, link: PropTypes.string };
CardUrl.defaultProps = { uri: undefined, link: '/' };

const ResultCard = ({ result }) => {
  const [expanded, setExpanded] = useState(false);
  const {type} = result;
  const label = { dataset: 'Dataset', resource: 'Resource', about: 'About' }[type];
  if (!label) return null;
  const description = plainText(result.description || result.desc);
  const sex = clinicalValues(result.case_sex || result.case_gender || result.case_sex_at_birth, true);
  const age = clinicalValues(result.case_age_at_diagnosis || result.case_age);
  const snippets = [...new Set(Array.isArray(result.text) && result.text.length ? result.text : [description])];
  return (
    <Card data-type={type} aria-label={`${label}: ${plainText(result.title)}`}>
      <div className="card-title-row">
<span className="badge-label">{label}</span>
        <h3><Link to={internalLink(result.link)}>{plainText(result.title)}</Link></h3>
      </div>
      <div className="card-data">
        {type === 'dataset' && (
<>
          <div className="clinical-top">
            <Field label="Number of Cases:" value={typeof result.case_id === 'number' ? result.case_id.toLocaleString() : plainText(result.case_id)} />
            <Field label="Case Sex:" value={sex} />
            <Field label="Age at Diagnosis:" value={age} />
          </div>
          <Field label="Case Race:" value={clinicalValues(result.case_race, true)} />
          <Field label="Case Disease Diagnosis:" value={clinicalValues(result.case_disease_diagnosis)} />
</>
)}
        {type === 'resource' && (
<>
          {description && (
<div className="description-row">
<span className="field-label">Description:</span>
            <button
              type="button"
              className="description-toggle"
              aria-expanded={expanded}
              aria-label={`${expanded ? 'Collapse' : 'Expand'} description for ${plainText(result.title)}`}
              onClick={() => setExpanded(!expanded)}
            >
              <span className="description-copy">{description}</span>
<img src={expandIcon} alt="" aria-hidden="true" />
            </button>
</div>
)}
          <div className="resource-meta">
<Field label="Resource Type:" value={plainText(result.resource_type)} />
            <Field label="Date Updated:" value={displayDate(result.data_update_date)} />
          </div>
          <CardUrl uri={result.resource_uri} link={result.link} />
</>
)}
        {type === 'about' && (
<>
<p className="about-copy">
{snippets.map((snippet, index) => (
<React.Fragment key={snippet}>
{index > 0 ? ' … ' : ''}
{highlightedText(snippet)}
</React.Fragment>
))}
</p>
          <CardUrl link={result.link || result.page} />
</>
)}
      </div>
    </Card>
  );
};
ResultCard.propTypes = { result: PropTypes.object.isRequired };

const SearchResult = ({ resultList }) => <ResultList>{resultList.map((result) => <ResultCard key={`${result.type}:${result.id}`} result={result} />)}</ResultList>;
SearchResult.propTypes = { resultList: PropTypes.array.isRequired };
export default SearchResult;
