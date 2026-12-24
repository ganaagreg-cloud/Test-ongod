/** Paragraphs and bulleted lists of a text page (the legal pages and Тусламж). */
export function SiteParagraphs({ body }: { body: ReadonlyArray<string | readonly string[]> }) {
  return body.map((part, index) =>
    typeof part === 'string' ? (
      <p key={index}>{part}</p>
    ) : (
      <ul key={index}>
        {part.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    ),
  );
}
