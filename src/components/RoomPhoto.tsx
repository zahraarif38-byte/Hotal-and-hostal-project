// A room photo from Supabase Storage, or a grey box if there is none.
import { photoUrl } from "@/lib/rooms";

export function RoomPhoto({ path, alt, className = "" }: { path?: string; alt: string; className?: string }) {
  if (!path) {
    return (
      <div className={`flex items-center justify-center bg-zinc-100 text-sm text-zinc-400 ${className}`}>
        No photo
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photoUrl(path)} alt={alt} className={`object-cover ${className}`} />;
}
