// Short display names and descriptions keyed by Apify slug.
const cardCopy = {
  "website-leads-database": [
    "Website Leads Database",
    "Search 15 website sources by country, industry and technology for business emails and phones.",
    null
  ],
  "tech-stack-lookup": [
    "Website Technology Lookup",
    "Identify technologies on a site or find companies using a specific tool.",
    ""
  ],
  "facebook-reels-video-scraper": [
    "Facebook Reels Scraper",
    "Collect public Reels with video links, view counts and engagement metrics.",
    "facebook"
  ],
  "facebook-profile-scraper": [
    "Facebook Profile & Posts Scraper",
    "Export public posts, activity and available contact details from Facebook profiles.",
    "facebook"
  ],
  "whatsapp-number-validator": [
    "WhatsApp Number Validator",
    "Standardize phone lists and check for signs of WhatsApp registration.",
    "whatsapp"
  ],
  "shopify-store-analyzer": [
    "Shopify Store Analyzer",
    "See which apps a Shopify store uses and find its public contact details.",
    "shopify"
  ],
  "contact-page-form-finder": [
    "Contact Page & Form Finder",
    "Locate contact pages and forms across a list of websites.",
    ""
  ],
  "google-maps-scraper-emails-contact-details-leads": [
    "Google Maps Scraper",
    "Find local businesses and collect addresses, websites and phone numbers.",
    "google-maps"
  ],
  "apify-actor-job-leads": [
    "Job Leads Scraper",
    "Compare open roles by salary, required skills and hiring company.",
    ""
  ],
  "google-play-reviews-scraper": [
    "Google Play Scraper",
    "Search apps and collect user reviews with developer replies.",
    "googleplay"
  ],
  "tiktok-shop-scraper": [
    "TikTok Shop Product Scraper",
    "Compare product prices, stock and sales across TikTok Shop listings.",
    "tiktok"
  ],
  "wix-leads-database": [
    "Wix Leads Database",
    "Find sites built with Wix and filter by location and contact details.",
    "wix"
  ],
  "ad-library-scraper-facebook-tiktok-google-ads": [
    "Ad Library Scraper",
    "Research advertisers and compare creatives across public ad libraries.",
    ""
  ],
  "magento-leads-database": [
    "Magento Leads Database",
    "Find Magento stores by market and available business contacts.",
    "magento"
  ],
  "clutch-company-search": [
    "Clutch Company Search",
    "Compare agencies by client ratings and hourly rates.",
    ""
  ],
  "github-profile-scraper": [
    "GitHub Profile Scraper",
    "Find developers by profile and collect public contact details.",
    "github"
  ],
  "shopify-product-scraper": [
    "Shopify Product Scraper",
    "Export products, variants and prices from Shopify storefronts.",
    "shopify"
  ],
  "walmart-seller-revenue-product-opportunity-analyzer": [
    "Walmart Seller Analyzer",
    "Estimate sales and revenue from a sample of Walmart products.",
    ""
  ],
  "temu-product-scraper": [
    "Temu Product Scraper",
    "Track product prices, ratings and reported sales on Temu.",
    ""
  ],
  "linkedin-profile-scraper-no-cookies": [
    "LinkedIn Profile Scraper",
    "Collect public work histories, skills and company details.",
    "linkedin"
  ],
  "maigret-username-osint": [
    "Username Search",
    "Find matching public profiles across social networks and check the evidence.",
    ""
  ],
  "whatsapp-data-lookup": [
    "WhatsApp Number Lookup",
    "Look up available profile details and business information for a number.",
    "whatsapp"
  ],
  "temp-email": [
    "Temp Email API",
    "Create a disposable inbox and retrieve messages through the API.",
    ""
  ],
  "tiktok-shadow-ban-checker": [
    "TikTok Shadow Ban Checker",
    "Check public video visibility and review the signals behind the score.",
    "tiktok"
  ],
  "amazon-reviews-scraper": [
    "Amazon Reviews Scraper",
    "Collect customer reviews with ratings and publication dates.",
    "amazon"
  ],
  "fiverr-seller-scraper": [
    "Fiverr Seller Scraper",
    "Research seller profiles and available service listings on Fiverr.",
    "fiverr"
  ],
  "real-estate-skip-trace-go": [
    "Property Owner Search",
    "Research property owners and check available public contact records.",
    ""
  ],
  "yelp-business-scraper": [
    "Yelp Business Scraper",
    "Find local businesses, ratings and contact details on Yelp.",
    "yelp"
  ],
  "amazon-product-scraper": [
    "Amazon Product Scraper",
    "Collect product details, pricing and ratings from Amazon listings.",
    "amazon"
  ],
  "crunchbase-scraper": [
    "Crunchbase Scraper",
    "Research company profiles and public business contacts.",
    "crunchbase"
  ],
  "email-deliverability-checker": [
    "Email Verifier & Finder",
    "Find email candidates and check domain and mailbox signals.",
    ""
  ],
  "linkedin-jobs-scraper": [
    "LinkedIn Jobs Scraper",
    "Compare employers, salaries and locations across job listings.",
    "linkedin"
  ],
  "facebook-marketplace-scraper": [
    "Facebook Marketplace Scraper",
    "Collect public listings with prices and item details.",
    "facebook"
  ],
  "app-revenue-analyzer": [
    "App Revenue Analyzer",
    "Compare app store activity with estimated downloads and revenue.",
    "appstore"
  ],
  "woocommerce-product-scraper": [
    "WooCommerce Scraper",
    "Export product catalogs and prices from WooCommerce sites.",
    "woocommerce"
  ],
  "instagram-profile-scraper": [
    "Instagram Profile Scraper",
    "Collect public profile details and account metrics.",
    "instagram-icon"
  ],
  "pinterest-scraper": [
    "Pinterest Profile Scraper",
    "Research Pinterest profiles and their public activity.",
    "pinterest"
  ],
  "similarweb-scraper": [
    "Similarweb Scraper",
    "Compare available traffic and audience metrics across websites.",
    ""
  ],
  "local-business-lead-finder-pro": [
    "Local Lead Finder Pro",
    "Find US businesses and enrich websites with contacts and audit results.",
    ""
  ],
  "image-cdn-upload": [
    "Image Hosting API",
    "Upload images from URLs or Apify storage and get hosted links.",
    ""
  ],
  "universal-rss-scraper": [
    "RSS Feed Scraper",
    "Turn feed entries into structured records with article links.",
    ""
  ],
  "adobe-stock-scraper": [
    "Adobe Stock Scraper",
    "Collect stock asset details from Adobe Stock listings.",
    ""
  ],
  "producthunt-scraper": [
    "Product Hunt Scraper",
    "Research product launches and their public engagement.",
    "producthunt"
  ],
  "website-traffic-database": [
    "Website Traffic Database",
    "Find websites by indexed traffic estimates and rankings.",
    ""
  ],
  "app-developer-leads": [
    "App Developer Leads",
    "Group app publishers by store and find public developer contacts.",
    ""
  ],
  "zillow-scraper": [
    "Zillow Scraper",
    "Search homes and land listings by location and property filters.",
    "zillow"
  ],
  "yc-companies-scraper": [
    "YC Companies Scraper",
    "Explore Y Combinator companies by batch and industry.",
    ""
  ],
  "domain-intelligence-scraper": [
    "WHOIS & DNS Lookup",
    "Check domain registration details and DNS records in bulk.",
    ""
  ],
  "tiktok-shop-seller-product-creator-gmv-analyzer": [
    "TikTok Shop GMV Analyzer",
    "Estimate sales volume from seller, product and creator activity.",
    "tiktok"
  ],
  "youtube-channel-stats": [
    "YouTube Channel Analyzer",
    "Compare channel statistics and video performance.",
    "youtube-icon"
  ],
  "glassdoor-jobs-scraper": [
    "Glassdoor Jobs Scraper",
    "Compare job listings, salary details and employer ratings.",
    "glassdoor"
  ],
  "amazon-bestsellers-scraper": [
    "Amazon Bestsellers Scraper",
    "Explore top products by category and rank.",
    "amazon"
  ],
  "image-text-remover": [
    "Image Text Remover",
    "Remove text overlays from photos and download the edited images.",
    ""
  ],
  "woocommerce-store-analyzer": [
    "WooCommerce Analyzer",
    "Inspect catalog samples and identify visible plugins and technologies.",
    "woocommerce"
  ],
  "zillow-property-scraper": [
    "Zillow Property Details Scraper",
    "Collect property facts, prices and photos for individual listings.",
    "zillow"
  ],
  "facebook-reviews-scraper": [
    "Facebook Reviews Scraper",
    "Collect public business reviews and recommendations.",
    "facebook"
  ],
  "youtube-channel-business-email-scraper": [
    "YouTube Channel Email Scraper",
    "Find publicly listed business emails for YouTube channels.",
    "youtube-icon"
  ],
  "clutch-company-scraper": [
    "Clutch Company Scraper",
    "Research agency profiles, services and client reviews.",
    ""
  ],
  "email-validator": [
    "Email Validator",
    "Check email syntax, mail records and disposable address signals.",
    ""
  ],
  "zara-product-scraper": [
    "ZARA Product Scraper",
    "Track product details and prices across ZARA listings.",
    ""
  ],
  "indeed-jobs-scraper": [
    "Indeed Jobs Scraper",
    "Collect job descriptions, employers and locations from Indeed.",
    "indeed"
  ],
  "newegg-product-scraper": [
    "Newegg Product Scraper",
    "Compare product specifications and prices from Newegg listings.",
    ""
  ],
  "shopify-leads-database": [
    "Shopify Store Leads",
    "Export indexed Shopify domains with available business contacts.",
    "shopify"
  ],
  "shopify-advertiser-leads-finder": [
    "Shopify Advertiser Leads Finder",
    "Find Shopify stores advertising on Facebook and Instagram.",
    "shopify"
  ],
  "threads-scraper": [
    "Threads Scraper",
    "Collect public profiles, posts and search results from Threads.",
    "threads"
  ],
  "wordpress-plugins-scraper": [
    "WordPress Plugins Scraper",
    "Research WordPress plugins and their directory listings.",
    "wordpress"
  ],
  "store-leads-database": [
    "Ecommerce Store Leads",
    "Search seven store platforms for businesses by country and contacts.",
    ""
  ],
  "google-ads-transparency-scraper": [
    "Google Ads Transparency Scraper",
    "Explore advertisers and creatives in the Ads Transparency Center.",
    "google"
  ],
  "aI-background-changer": [
    "AI Background Changer",
    "Replace photo backgrounds and download the edited images.",
    ""
  ],
  "stackowerflow-scraper": [
    "Stack Overflow Profile Scraper",
    "Research developer profiles and public activity on Stack Overflow.",
    "stackoverflow"
  ],
  "xhs-notes-collector": [
    "Xiaohongshu Scraper (小红书)",
    "Find public RedNote posts, videos and trending topics.",
    ""
  ],
  "shopify-store-leads-scraper": [
    "Shopify Store Leads Scraper",
    "Find Shopify sellers by category, origin and product filters.",
    "shopify"
  ],
  "wordpress-leads-database": [
    "WordPress Leads Database",
    "Find WordPress websites by location and available contact details.",
    "wordpress"
  ],
  "naver-smartstore-source-probe": [
    "Naver Brand Store Scraper",
    "Track prices, stock and delivery details across Naver stores.",
    ""
  ],
  "trustpilot-scraper-reviews-ratings-api": [
    "Trustpilot Reviews Scraper",
    "Filter customer reviews by rating and collect company replies.",
    "trustpilot"
  ],
  "trustpilot-reviews-scraper": [
    "Trustpilot Review Export",
    "Export customer reviews and ratings for a company.",
    "trustpilot"
  ],
  "squarespace-leads-database": [
    "Squarespace Leads Database",
    "Find Squarespace websites and their public business contacts.",
    "squarespace"
  ],
  "woocommerce-leads-database": [
    "WooCommerce Leads Database",
    "Search WooCommerce stores by city, keyword or technology.",
    "woocommerce"
  ],
  "domain-subdomain-finder": [
    "Domain & Subdomain Finder",
    "Discover related domains and subdomains for a website.",
    ""
  ],
  "bigcommerce-leads-database": [
    "BigCommerce Leads Database",
    "Find BigCommerce stores with public contact information.",
    "bigcommerce"
  ],
  "prestashop-leads-database": [
    "PrestaShop Leads Database",
    "Search PrestaShop stores by market and business contacts.",
    ""
  ],
  "stock-signals-scanner": [
    "Stock Signals Scanner",
    "Check stocks and ETFs for price breakouts and moving average crosses.",
    ""
  ],
  "aldi-australia-products-price-monitor": [
    "ALDI Australia Scraper",
    "Compare product listings and prices at ALDI Australia.",
    ""
  ],
  "tennis-abstract-bulk-scraper": [
    "Tennis Results & Rankings",
    "Explore ATP and WTA results, rankings and head-to-head records.",
    ""
  ],
  "youtube-transcripts-scraper": [
    "YouTube Transcripts & Subtitles",
    "Export video captions as text or timestamped subtitle files.",
    "youtube-icon"
  ],
  "steam-reviews-source-probe": [
    "Steam Reviews",
    "Collect game reviews with playtime and publication dates.",
    "steam"
  ],
  "bluesky-public-posts-scraper": [
    "Bluesky Scraper",
    "Collect public posts and engagement metrics from Bluesky.",
    "bluesky"
  ],
  "bilibili-popular-videos-prototype": [
    "Bilibili Popular Videos",
    "Compare popular video metrics across saved snapshots.",
    "bilibili"
  ],
  "currency-reference-monitor": [
    "Live FX & Metals Rates",
    "Get indicative bid and ask prices for currencies and metals.",
    ""
  ],
  "insider-transactions-monitor": [
    "Insider Transactions Monitor",
    "Track insider purchases and sales reported in Form 4 filings.",
    ""
  ],
  "sec-filing-watchlist": [
    "SEC Filing Watchlist",
    "Monitor company filings and identify new SEC submissions.",
    ""
  ],
  "app-store-reviews-scraper": [
    "App Store Reviews Scraper",
    "Collect user ratings and reviews for App Store listings.",
    "appstore"
  ],
  "substack-archive-scraper": [
    "Substack Archive Scraper",
    "Export public newsletter posts with clean article text.",
    "substack"
  ],
  "telegram-public-channels-scraper": [
    "Telegram Channel Scraper",
    "Collect posts from public Telegram channels.",
    "telegram"
  ],
  "linkedin-company-scraper": [
    "LinkedIn Company Scraper",
    "Research company websites, industries and organization details.",
    "linkedin"
  ],
  "google-news-search": [
    "Google News Search",
    "Search news coverage and collect article links and publishers.",
    "google"
  ],
  "fx-metals-monitor": [
    "Currency & Metals Monitor",
    "Monitor daily currency rates and compare gold and silver prices.",
    ""
  ],
  "website-tech-detector": [
    "Tech Stack Detector",
    "Detect the technologies used on a list of websites.",
    ""
  ],
  "website-audit-leads": [
    "Web Design & SEO Leads",
    "Find potential clients by website audit results and technology.",
    ""
  ],
  "business-locations-analyzer": [
    "Business Locations Analyzer",
    "Filter business locations by category, country and contact fields.",
    ""
  ],
  "amazon-seller-revenue-strategy-analyzer": [
    "Amazon Seller Analyzer",
    "Research Amazon sellers and compare their product listings.",
    "amazon"
  ],
  "airbnb-revenue-occupancy-roi-analyzer": [
    "Airbnb Revenue & ROI Analyzer",
    "Model rental returns using listing data and your assumptions.",
    "airbnb"
  ],
  "coles-basket-price-monitor": [
    "Coles Scraper",
    "Compare products and prices across Coles listings.",
    ""
  ],
  "product-photo-upscaler": [
    "Product Photo Upscaler",
    "Increase product image resolution for online catalogs.",
    ""
  ],
  "woocommerce-checkout-leads-database": [
    "WooCommerce Checkout Leads",
    "Find sites with evidence of a WooCommerce checkout.",
    "woocommerce"
  ],
  "mailchimp-leads-database": [
    "Mailchimp Leads Database",
    "Find websites with detected Mailchimp integrations.",
    "mailchimp"
  ],
  "joomla-leads-database": [
    "Joomla Leads Database",
    "Discover sites built with Joomla and find public contacts.",
    "joomla"
  ],
  "aspnet-leads-database": [
    "ASP.NET Leads Database",
    "Research websites using ASP.NET and filter business leads.",
    ""
  ],
  "mixed-website-leads-database": [
    "Mixed Website Leads",
    "Combine indexed website sources to find technology matches.",
    ""
  ],
  "cisa-kev-inventory-matcher": [
    "CISA KEV Inventory Matcher",
    "Compare an asset inventory with the CISA KEV catalog.",
    ""
  ],
  "facebook-ad-library-scraper": [
    "Facebook Ad Library Scraper",
    "Compare public ad creatives and advertiser details.",
    "facebook"
  ],
  "woolworths-products-price-monitor": [
    "Woolworths Scraper",
    "Track grocery listings and prices at Woolworths.",
    ""
  ],
  "google-trends-country-watch": [
    "Google Trends Country Watch",
    "Monitor trending searches by country.",
    "google"
  ],
  "batch-image-converter": [
    "Batch Image Converter",
    "Convert multiple images to a new format in one run.",
    ""
  ],
  "totp-generator": [
    "TOTP Generator",
    "Generate time-based verification codes and check their expiry.",
    ""
  ],
  "video-watermark-upscale-lab": [
    "Video Watermark Removal & Upscaler",
    "Upscale short videos or edit a selected watermark region.",
    ""
  ],
  "facebook-comments-scraper": [
    "Facebook Comments Scraper",
    "Collect public comments and replies from Facebook posts.",
    "facebook"
  ],
  "shopify-app-market-analyzer": [
    "Shopify App Market Analyzer",
    "Research Shopify niches and identify apps used by stores.",
    "shopify"
  ],
  "skip-trace-people-finder": [
    "People & Contact Search",
    "Search public contact records by name, address, phone or email.",
    ""
  ],
  "fast-ai-watermark-remover": [
    "AI Watermark Remover",
    "Remove logos and watermarks from photos you own.",
    ""
  ],
  "apify-actor-local-leads": [
    "Local Lead Finder",
    "Find nearby businesses, including those without a website.",
    ""
  ],
  "ai-photo-upscaler": [
    "AI Image Upscaler",
    "Increase photo resolution by two or four times.",
    ""
  ],
  "background-remover": [
    "AI Background Remover",
    "Isolate a photo subject and export a transparent background.",
    ""
  ],
  "reddit-scraper": [
    "Reddit Profile Scraper",
    "Explore public user profiles and posting activity.",
    "reddit"
  ],
  "taobao-tmall-product-analyzer": [
    "Taobao Product Analyzer",
    "Analyze Taobao and Tmall products using available listing data.",
    ""
  ],
  "upwork-job-scraper": [
    "Upwork Job Scraper",
    "Filter freelance jobs and score listings against your criteria.",
    "upwork"
  ]
};
