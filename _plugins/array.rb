require 'liquid'

module Jekyll
  module ArrayFilters
    # filter out empty and trim entries in array
    def array_filter(array)
      return array
        .map{|x| x.is_a?(String) ? x.strip() : x}
        .select{|x| x and x != ""}
    end

    # Keep journal-verified records when Crossref does not index them.
    def nhml_publications(curated, generated)
      by_doi = {}
      Array(generated).each do |work|
        next unless work["nhml_publication"] && work["id"] && work["date"].to_s >= "2005"

        by_doi[work["id"].downcase] = work
      end
      Array(curated).each do |work|
        doi = work.fetch("id").downcase
        by_doi[doi] = by_doi.fetch(doi, {}).merge(work)
      end
      by_doi.values
        .select { |work| !work["title"].to_s.empty? && work["date"].to_s >= "2005" }
        .sort_by { |work| work["date"].to_s }.reverse
    end

    # omit middle items of array with ellipsis, leave N items on either side
    def array_carve(array, length = 3)
      if array.length <= length * 2
        return array
      else
        left = array.slice(0, length) || []
        right = array.slice(-length, length) || []
        return [left, "...", right].flatten()
      end
    end
  end
end

Liquid::Template.register_filter(Jekyll::ArrayFilters)
