export default function ReviewReply({ reply }) {
  if (!reply?.text) return null;
  return (
    <aside className="mt-3 rounded-xl border border-[#e5d8c8] bg-[#f8f3eb] p-4 text-sm text-[#544638]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-[#8b6536]">Scentify · Phản hồi từ cửa hàng</strong>
        {reply.updatedAt && <time className="text-xs text-[#786b60]" dateTime={reply.updatedAt}>{new Date(reply.updatedAt).toLocaleString('vi-VN')}</time>}
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words">{reply.text}</p>
    </aside>
  );
}
