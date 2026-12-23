package com.devhub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DevHubApiApplicationTests {
	@Autowired
	private MockMvc mockMvc;

	@Test
	void registrationCreatesAnIsolatedWorkspaceAndRequiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/projects"))
				.andExpect(status().isUnauthorized());

		String firstEmail = "first-" + UUID.randomUUID() + "@example.com";
		String firstToken = register(firstEmail);
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"email\":\"" + firstEmail + "\",\"password\":\"correct-horse-27\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.user.email").value(firstEmail));
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"email\":\"" + firstEmail + "\",\"password\":\"not-the-password\"}"))
				.andExpect(status().isUnauthorized());
		MvcResult projectResult = mockMvc.perform(post("/api/projects")
						.header("Authorization", "Bearer " + firstToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"Personal API\",\"description\":\"A private project\",\"language\":\"Java\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Personal API"))
				.andReturn();
		var project = new com.fasterxml.jackson.databind.ObjectMapper()
				.readTree(projectResult.getResponse().getContentAsString(StandardCharsets.UTF_8));
		long projectId = project.get("id").asLong();

		MvcResult taskResult = mockMvc.perform(post("/api/tasks")
						.header("Authorization", "Bearer " + firstToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"title\":\"Finish API\",\"status\":\"TODO\",\"priority\":\"HIGH\",\"projectId\":" + projectId + "}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.projectName").value("Personal API"))
				.andReturn();
		var task = new com.fasterxml.jackson.databind.ObjectMapper()
				.readTree(taskResult.getResponse().getContentAsString(StandardCharsets.UTF_8));
		mockMvc.perform(put("/api/tasks/" + task.get("id").asLong())
						.header("Authorization", "Bearer " + firstToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"title\":\"Finish API\",\"status\":\"COMPLETED\",\"priority\":\"HIGH\",\"projectId\":" + projectId + "}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("COMPLETED"));
		mockMvc.perform(get("/api/analytics/summary").header("Authorization", "Bearer " + firstToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.completedTaskCount").value(1));
		mockMvc.perform(post("/api/bugs")
						.header("Authorization", "Bearer " + firstToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"title\":\"Broken response\",\"description\":\"The endpoint returns an error\",\"severity\":\"HIGH\",\"priority\":\"HIGH\",\"status\":\"OPEN\",\"projectId\":" + projectId + "}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.projectName").value("Personal API"));
		mockMvc.perform(post("/api/snippets")
						.header("Authorization", "Bearer " + firstToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"title\":\"Fetch helper\",\"language\":\"JavaScript\",\"code\":\"async function getData() {}\",\"tags\":\"http\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.code").value("async function getData() {}"));
		mockMvc.perform(post("/api/api-requests")
						.header("Authorization", "Bearer " + firstToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"List users\",\"method\":\"GET\",\"url\":\"https://example.com/users\",\"headers\":\"{}\",\"body\":\"\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.method").value("GET"));

		String secondToken = register("second-" + UUID.randomUUID() + "@example.com");
		mockMvc.perform(get("/api/projects").header("Authorization", "Bearer " + secondToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$").isEmpty());
	}

	private String register(String email) throws Exception {
		MvcResult result = mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"name\":\"Dev User\",\"email\":\"" + email + "\",\"password\":\"correct-horse-27\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.user.email").value(email))
				.andExpect(jsonPath("$.user.passwordHash").doesNotExist())
				.andReturn();
		String response = result.getResponse().getContentAsString(StandardCharsets.UTF_8);
		var json = new com.fasterxml.jackson.databind.ObjectMapper().readTree(response);
		Assertions.assertTrue(json.hasNonNull("token"));
		return json.get("token").asText();
	}
}
