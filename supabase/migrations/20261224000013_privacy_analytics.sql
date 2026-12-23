-- Google Analytics is now in use, so the privacy policy says so.
update public.pages set body_html = replace(body_html, 'If Google Analytics is switched on, it loads only when you have not opted out.', 'Google Analytics, loaded through Google Tag Manager, counts visits. It does not load when you have opted out.') where path = '/privacy-policy/';
