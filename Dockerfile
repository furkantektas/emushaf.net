FROM busybox:1.35

# Create a non-root user to own the files and run our server
RUN adduser -D static
USER static
WORKDIR /home/static

# Copy the static website
COPY out .

# Shows our own page for addresses that do not exist
COPY httpd.conf /etc/httpd.conf

# Run BusyBox httpd
CMD ["busybox", "httpd", "-f", "-v", "-p", "80"]