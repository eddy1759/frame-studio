"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FolderOpen, Search, LayoutGrid, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { albumsApi, AlbumSearchItem } from "@/lib/api/albums";

export default function PublicAlbumsPage() {
  const [search, setSearch] = useState("");
  const [albums, setAlbums] = useState<AlbumSearchItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPublicAlbums() {
      try {
        setLoading(true);
        // Fetch all public albums
        const res = await albumsApi.search({ limit: 50 });
        setAlbums(res.data);
      } catch (error) {
        console.error("Failed to fetch public albums:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchPublicAlbums();
  }, []);

  // Client-side filtering for better UX as backend search is limited
  const filteredAlbums = albums.filter(a => 
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    (a.owner.displayName?.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading && albums.length === 0) {
    return (
      <div className="container mx-auto px-4 py-32 flex flex-col items-center justify-center">
        <RefreshCw className="h-10 w-10 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground animate-pulse">Exploring the gallery...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-screen-xl">
      <div className="mb-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">Public Albums</h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Explore curated collections of framed images shared by the community.
          </p>
        </div>
        
        <div className="w-full md:w-72">
          <Input 
            icon={<Search className="h-4 w-4" />}
            placeholder="Search albums..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {albums.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-10 w-10 text-muted-foreground/50" />}
          title="No public albums"
          description="There are currently no public albums available to view."
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3">
          {filteredAlbums.map((album) => (
            <Link key={album.id} href={`/albums/${album.shortCode}`} className="group flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card hover:border-primary/50 transition-all hover:shadow-xl hover:shadow-primary/5">
              <div className="relative aspect-[4/3] bg-muted/20 overflow-hidden">
                {album.coverThumbnailUrl ? (
                  <img src={album.coverThumbnailUrl} alt={album.name} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/30">
                    <LayoutGrid className="h-10 w-10 text-muted-foreground/30 mb-2" />
                  </div>
                )}
                
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />
                
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="font-bold text-xl text-white mb-1 drop-shadow-md truncate">{album.name}</h3>
                  <div className="flex items-center justify-between text-white/80 text-sm font-medium">
                    <span>by {album.owner.displayName || "Anonymous"}</span>
                    <span className="bg-black/40 backdrop-blur-md px-2.5 py-0.5 rounded-full text-xs border border-white/10">
                      {album.renderCount} images
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
