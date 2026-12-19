from sitelib import Site

def main():
    site = Site()

    # Registration order sets the top navigation order.
    site.register_page('index.html', 'About', ['pubs', 'timeline'])
    site.register_page('projects.html', 'Projects')
    site.register_page('resume.html', 'CV')
    site.register_page('photography.html', 'Photography', ['photos'])

    site.build()

if __name__ == "__main__":
    main()
