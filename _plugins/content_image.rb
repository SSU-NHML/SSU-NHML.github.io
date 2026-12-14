require "digest"

module ContentImage
  # Bust the browser cache for CMS uploads that are replaced at the same URL.
  def cms_image_revision(url, source)
    key = source.to_s.delete_prefix("/")
    return url unless key.match?(%r{\Aimages/uploads/(?!\.)[^/]+\z})

    path = File.join(@context.registers[:site].source, key)
    return url unless File.file?(path)

    revisions = (@context.registers[:site].instance_variable_get(:@cms_image_revisions) || {})
    @context.registers[:site].instance_variable_set(:@cms_image_revisions, revisions)
    stat = File.stat(path)
    cache_key = [path, stat.size, stat.mtime]
    revision = revisions[cache_key] ||= Digest::SHA256.file(path).hexdigest[0, 12]
    "#{url}?v=#{revision}"
  end
end

Liquid::Template.register_filter(ContentImage)
