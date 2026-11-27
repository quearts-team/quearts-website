import type { News } from "#/models/news";

// TODO: change media type string -> ArtWorkUrl?
type SourceMedia = {
  media: string;
  link: string | undefined;
}

export const getSource = (news: News): SourceMedia => {
  const source: SourceMedia = 
    news.links?.youtube ? ({ 
      media: "Youtube", link: news.links?.youtube
    }) : ({ 
      media: "niconico", link: news.links?.niconico
    }) 
  
  return source;
}