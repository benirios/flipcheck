interface Props {
  confidence: number;
}

export default function ConfidenceBadge({ confidence }: Props) {
  if (confidence >= 75) return null;

  return (
    <div className="flex items-center gap-2 bg-amber-500/8 border border-amber-500/15 text-amber-400/80 rounded-lg px-3 py-2 text-xs font-medium">
      <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      </svg>
      Low confidence — review manually
    </div>
  );
}
